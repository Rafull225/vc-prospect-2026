import json
from datetime import datetime, timedelta
from types import SimpleNamespace

import pytest

import main


@pytest.fixture
def with_gemini_key(monkeypatch):
    monkeypatch.setattr(main, "GEMINI_API_KEY", "test-key")


def fake_gemini(monkeypatch, *, text=None, error=None):
    def generate_content(prompt):
        if error is not None:
            raise error
        return SimpleNamespace(text=text)

    monkeypatch.setattr(main.gemini_model, "generate_content", generate_content)


def add_report(db, niche="n", skills="s", report=None, created_at=None):
    record = main.ThesisReport(
        niche=niche,
        skills=skills,
        report_json=json.dumps(report if report is not None else {"executive_summary": "x"}),
    )
    if created_at is not None:
        record.created_at = created_at
    db.add(record)
    db.commit()
    return record


def break_db(monkeypatch, db_session):
    def boom(*args, **kwargs):
        raise RuntimeError("db down")

    monkeypatch.setattr(db_session, "execute", boom)


class TestHealthCheck:
    def test_reports_service_status(self, client):
        body = client.get("/health").json()
        assert body["status"] == "ok"
        assert body["service"] == "vc-prospect-2026"

    def test_reports_gemini_configuration(self, client, monkeypatch):
        assert client.get("/health").json()["gemini_configured"] is False

    def test_stays_healthy_when_database_is_down(self, client, db_session, monkeypatch):
        break_db(monkeypatch, db_session)
        response = client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "degraded"
        assert response.json()["db_reachable"] is False


class TestReadinessCheck:
    def test_ready_when_database_is_reachable(self, client):
        response = client.get("/ready")
        assert response.status_code == 200
        assert response.json() == {"status": "ready", "db_reachable": True}

    def test_not_ready_when_database_is_down(self, client, db_session, monkeypatch):
        break_db(monkeypatch, db_session)
        response = client.get("/ready")
        assert response.status_code == 503
        assert response.json()["db_reachable"] is False


class TestReportsAuthentication:
    def test_rejects_request_without_credentials(self, anonymous_client):
        response = anonymous_client.get("/api/reports")
        assert response.status_code == 401
        assert response.json()["detail"] == "Invalid or missing API key."

    @pytest.mark.parametrize(
        "header",
        ["", "test-reports-key", "Basic test-reports-key", "Bearer wrong-key", "Bearer "],
    )
    def test_rejects_malformed_or_wrong_credentials(self, anonymous_client, header):
        response = anonymous_client.get("/api/reports", headers={"Authorization": header})
        assert response.status_code == 401

    def test_non_ascii_key_is_rejected_not_crashed(self, anonymous_client, monkeypatch):
        """compare_digest raises TypeError on non-ASCII str; compare bytes instead."""
        monkeypatch.setattr(main, "REPORTS_API_KEY", "clé-secrète")
        response = anonymous_client.get(
            "/api/reports", headers={"Authorization": "Bearer wrong-key"}
        )
        assert response.status_code == 401

    def test_non_ascii_key_matches_itself(self, monkeypatch):
        monkeypatch.setattr(main, "REPORTS_API_KEY", "clé-secrète")
        assert main.require_reports_key("Bearer clé-secrète") is None
        with pytest.raises(main.HTTPException):
            main.require_reports_key("Bearer clé-fausse")

    def test_disabled_when_no_key_is_configured(self, anonymous_client, monkeypatch):
        monkeypatch.setattr(main, "REPORTS_API_KEY", "")
        response = anonymous_client.get(
            "/api/reports", headers={"Authorization": "Bearer test-reports-key"}
        )
        assert response.status_code == 503


class TestUnhandledErrors:
    def test_returns_json_with_cors_headers(self, client, monkeypatch):
        """A 500 must stay readable in the browser, which needs the CORS header."""
        def boom(*args, **kwargs):
            raise RuntimeError("kaboom")

        monkeypatch.setattr(main, "get_mock_thesis", boom)
        response = client.post(
            "/api/generate-thesis",
            json={"niche": "fintech", "skills": "ops"},
            headers={"Origin": "http://localhost:5173"},
        )
        assert response.status_code == 500
        assert response.json()["detail"].startswith("Internal server error")
        assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


class TestGetRecentReports:
    def test_returns_empty_list_when_no_reports(self, client):
        assert client.get("/api/reports").json() == []

    def test_returns_reports_newest_first(self, client, db_session):
        now = datetime.utcnow()
        add_report(db_session, niche="older", created_at=now - timedelta(hours=1))
        add_report(db_session, niche="newer", created_at=now)

        body = client.get("/api/reports").json()
        assert [r["niche"] for r in body] == ["newer", "older"]

    def test_deserializes_stored_report_json(self, client, db_session):
        add_report(db_session, report={"executive_summary": "deep dive"})
        assert client.get("/api/reports").json()[0]["report"]["executive_summary"] == "deep dive"

    def test_respects_limit_parameter(self, client, db_session):
        now = datetime.utcnow()
        for i in range(3):
            add_report(db_session, niche=f"n{i}", created_at=now + timedelta(minutes=i))
        assert len(client.get("/api/reports?limit=2").json()) == 2

    @pytest.mark.parametrize("limit", [0, 51, "abc"])
    def test_rejects_out_of_range_limit(self, client, limit):
        assert client.get(f"/api/reports?limit={limit}").status_code == 422

    def test_reports_database_error_as_unavailable(self, client, db_session, monkeypatch):
        def boom(*args, **kwargs):
            raise RuntimeError("db down")

        monkeypatch.setattr(db_session, "query", boom)
        response = client.get("/api/reports")
        assert response.status_code == 503
        assert "temporarily unavailable" in response.json()["detail"]

    def test_skips_records_with_corrupt_report_json(self, client, db_session):
        add_report(db_session, niche="good")
        corrupt = add_report(db_session, niche="corrupt")
        corrupt.report_json = "{not json"
        db_session.commit()

        body = client.get("/api/reports").json()
        assert [r["niche"] for r in body] == ["good"]


class TestGenerateThesisMockMode:
    def test_returns_mock_report_when_mock_requested(self, client, with_gemini_key):
        response = client.post(
            "/api/generate-thesis",
            json={"niche": "AI compliance", "skills": "Python", "mock": True},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["niche"] == "AI compliance"
        assert "AI compliance" in body["report"]["executive_summary"]

    def test_falls_back_to_mock_when_api_key_missing(self, client):
        response = client.post(
            "/api/generate-thesis", json={"niche": "fintech", "skills": "ops"}
        )
        assert response.status_code == 200
        assert response.json()["report"]["investment_recommendation"]["verdict"] == "STRONG BUY"

    def test_persists_report_and_returns_stored_id(self, client, db_session):
        body = client.post(
            "/api/generate-thesis", json={"niche": "fintech", "skills": "ops"}
        ).json()
        record = db_session.query(main.ThesisReport).one()
        assert body["id"] == str(record.id)
        assert body["created_at"] == record.created_at.isoformat()

    def test_rejects_invalid_input(self, client):
        response = client.post("/api/generate-thesis", json={"niche": "", "skills": "ops"})
        assert response.status_code == 422

    def test_validation_detail_is_a_readable_string(self, client):
        response = client.post("/api/generate-thesis", json={"niche": "a;b", "skills": "ops"})
        detail = response.json()["detail"]
        assert isinstance(detail, str)
        assert "niche" in detail and "invalid characters" in detail

    @pytest.mark.parametrize(
        "niche",
        ["AI/ML tools for B2B + SaaS", "ML: python, c++", "fintech — payments"],
    )
    def test_accepts_common_technical_punctuation(self, client, niche):
        response = client.post(
            "/api/generate-thesis", json={"niche": niche, "skills": "ops"}
        )
        assert response.status_code == 200

    def test_flags_response_as_unpersisted_when_persistence_fails(
        self, client, db_session, monkeypatch
    ):
        def boom(*args, **kwargs):
            raise RuntimeError("write failed")

        monkeypatch.setattr(db_session, "commit", boom)
        response = client.post(
            "/api/generate-thesis", json={"niche": "fintech", "skills": "ops"}
        )
        assert response.status_code == 200
        body = response.json()
        assert body["persisted"] is False
        assert "could not be saved" in body["warning"]
        assert db_session.query(main.ThesisReport).count() == 0

    def test_marks_successful_response_as_persisted(self, client):
        body = client.post(
            "/api/generate-thesis", json={"niche": "fintech", "skills": "ops"}
        ).json()
        assert body["persisted"] is True
        assert body["warning"] is None


class TestGenerateThesisAiMode:
    def test_returns_parsed_ai_report(self, client, with_gemini_key, monkeypatch):
        report = main.get_mock_thesis("robotics", "hardware")
        report["executive_summary"] = "from gemini"
        fake_gemini(monkeypatch, text=f"```json\n{json.dumps(report)}\n```")

        body = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        ).json()
        assert body["report"]["executive_summary"] == "from gemini"

    @pytest.mark.parametrize(
        "message,expected",
        [
            ("Invalid API_KEY provided", "Invalid Gemini API key"),
            ("429 quota exceeded", "quota exceeded"),
            ("connection reset", "temporarily unavailable"),
        ],
    )
    def test_maps_gemini_errors_to_502(
        self, client, with_gemini_key, monkeypatch, message, expected
    ):
        fake_gemini(monkeypatch, error=RuntimeError(message))
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 502
        assert expected in response.json()["detail"]

    def test_rejects_unparseable_ai_output(self, client, with_gemini_key, monkeypatch):
        fake_gemini(monkeypatch, text="not json at all")
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 502
        assert "invalid report format" in response.json()["detail"]

    def test_rejects_ai_output_missing_required_keys(self, client, with_gemini_key, monkeypatch):
        fake_gemini(monkeypatch, text=json.dumps({"executive_summary": "only this"}))
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 502

    def test_rejects_ai_output_that_is_not_an_object(self, client, with_gemini_key, monkeypatch):
        fake_gemini(monkeypatch, text=json.dumps([1, 2, 3]))
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 502

    def test_reports_safety_block_as_client_error(self, client, with_gemini_key, monkeypatch):
        def generate_content(prompt):
            return SimpleNamespace(prompt_feedback=SimpleNamespace(block_reason="SAFETY"))

        monkeypatch.setattr(main.gemini_model, "generate_content", generate_content)
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 422
        assert "safety filters" in response.json()["detail"]

    def test_reports_empty_ai_text_as_bad_gateway(self, client, with_gemini_key, monkeypatch):
        fake_gemini(monkeypatch, text="   ")
        response = client.post(
            "/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"}
        )
        assert response.status_code == 502
        assert "empty response" in response.json()["detail"]

    def test_does_not_persist_when_ai_call_fails(
        self, client, db_session, with_gemini_key, monkeypatch
    ):
        fake_gemini(monkeypatch, error=RuntimeError("boom"))
        client.post("/api/generate-thesis", json={"niche": "robotics", "skills": "hardware"})
        assert db_session.query(main.ThesisReport).count() == 0
