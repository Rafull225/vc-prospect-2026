import json

import pytest
from pydantic import ValidationError

import main


class TestThesisRequestValidation:
    def test_accepts_valid_input(self):
        req = main.ThesisRequest(niche="AI compliance", skills="Python, sales")
        assert req.niche == "AI compliance"
        assert req.mock is False

    def test_strips_surrounding_whitespace(self):
        req = main.ThesisRequest(niche="  fintech  ", skills="  ops  ")
        assert req.niche == "fintech"
        assert req.skills == "ops"

    @pytest.mark.parametrize("value", ["", "   "])
    def test_rejects_empty_field(self, value):
        with pytest.raises(ValidationError, match="cannot be empty"):
            main.ThesisRequest(niche=value, skills="ops")

    def test_rejects_too_long_field(self):
        with pytest.raises(ValidationError, match="exceeds 500 characters"):
            main.ThesisRequest(niche="a" * 501, skills="ops")

    def test_accepts_field_at_max_length(self):
        req = main.ThesisRequest(niche="a" * 500, skills="ops")
        assert len(req.niche) == 500

    @pytest.mark.parametrize("value", ["<script>", "drop$table", "a\\b", "semi;colon"])
    def test_rejects_unsafe_characters(self, value):
        with pytest.raises(ValidationError, match="invalid characters"):
            main.ThesisRequest(niche=value, skills="ops")

    def test_accepts_accented_and_punctuated_characters(self):
        req = main.ThesisRequest(
            niche="Salud & Bienestar (España) 100% ñ",
            skills="Diseño, análisis - 'UX'",
        )
        assert "España" in req.niche

    def test_mock_flag_can_be_set(self):
        assert main.ThesisRequest(niche="n", skills="s", mock=True).mock is True


class TestCleanJsonResponse:
    def test_passes_through_plain_json(self):
        assert main.clean_json_response('  {"a": 1}  ') == '{"a": 1}'

    def test_strips_language_tagged_code_fence(self):
        assert main.clean_json_response('```json\n{"a": 1}\n```') == '{"a": 1}'

    def test_strips_bare_code_fence(self):
        assert main.clean_json_response('```\n{"a": 1}\n```') == '{"a": 1}'

    def test_leaves_inner_backticks_untouched(self):
        assert main.clean_json_response('{"a": "``b``"}') == '{"a": "``b``"}'


class TestBuildPrompt:
    def test_includes_system_instruction_and_inputs(self):
        prompt = main.build_prompt("robotics", "hardware design")
        assert main.SYSTEM_INSTRUCTION.strip() in prompt
        assert "TARGET NICHE: robotics" in prompt
        assert "FOUNDER SKILLS: hardware design" in prompt

    def test_wraps_user_input_in_delimiters(self):
        prompt = main.build_prompt("robotics", "hardware")
        assert prompt.index("=== ANALYST INPUT DATA") < prompt.index("TARGET NICHE")
        assert prompt.index("FOUNDER SKILLS") < prompt.index("=== END OF INPUT DATA ===")


class TestGetMockThesis:
    def test_contains_all_required_keys(self):
        report = main.get_mock_thesis("climate tech", "engineering")
        required = {
            "executive_summary", "market_analysis", "competitive_landscape",
            "founder_edge", "go_to_market", "financial_projections",
            "investment_recommendation", "market_metrics_chart",
        }
        assert required <= set(report)

    def test_interpolates_niche_and_skills(self):
        report = main.get_mock_thesis("climate tech", "engineering")
        assert "climate tech" in report["executive_summary"]
        assert "engineering" in report["founder_edge"]["skills_alignment"]

    def test_handles_whitespace_only_niche_without_index_error(self):
        report = main.get_mock_thesis("   ", "skills")
        assert "modern" in report["market_analysis"]["key_drivers"][0]

    def test_is_json_serializable(self):
        assert json.loads(json.dumps(main.get_mock_thesis("n", "s")))

    def test_chart_entries_have_expected_shape(self):
        chart = main.get_mock_thesis("n", "s")["market_metrics_chart"]
        assert len(chart) == 4
        for point in chart:
            assert set(point) == {"year", "tam", "projected_revenue"}


class TestParseReport:
    def test_parses_fenced_report(self):
        report = main.get_mock_thesis("n", "s")
        assert main.parse_report(f"```json\n{json.dumps(report)}\n```") == report

    def test_rejects_non_json(self):
        with pytest.raises(ValueError, match="not valid JSON"):
            main.parse_report("not json")

    def test_rejects_non_object_json(self):
        with pytest.raises(ValueError, match="expected a JSON object"):
            main.parse_report("[1, 2, 3]")

    def test_names_missing_keys(self):
        with pytest.raises(ValueError, match="market_analysis"):
            main.parse_report(json.dumps({"executive_summary": "only this"}))


class TestDescribeGeminiError:
    @pytest.mark.parametrize(
        "exc,expected",
        [
            (RuntimeError("Invalid API_KEY"), "Invalid Gemini API key"),
            (RuntimeError("429 quota exceeded"), "quota exceeded"),
            (RuntimeError("deadline exceeded"), "timed out"),
            (RuntimeError("connection reset"), "temporarily unavailable"),
        ],
    )
    def test_maps_known_failures(self, exc, expected):
        assert expected in main.describe_gemini_error(exc)
