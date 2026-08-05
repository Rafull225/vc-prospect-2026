const DEFAULT_API_URL = 'http://localhost:8000'

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API_URL

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`

interface ValidationIssue { loc?: unknown[]; msg?: string }

/**
 * Turns an error body into a sentence. FastAPI validation errors arrive as an
 * array of issues, which renders as `[object Object]` when used directly.
 */
export const errorMessage = (body: unknown, status: number): string => {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string' && detail.trim()) return detail
  if (Array.isArray(detail)) {
    const issues = (detail as ValidationIssue[])
      .map(issue => {
        const field = (issue.loc ?? []).filter(part => part !== 'body' && part !== 'query').join('.')
        return issue.msg ? (field ? `${field}: ${issue.msg}` : issue.msg) : null
      })
      .filter((line): line is string => Boolean(line))
    if (issues.length) return issues.join(' ')
  }
  return `Server error (HTTP ${status}).`
}

export interface HealthResult {
  ok: boolean
  /** Why the check failed; null when healthy. */
  detail: string | null
}

export const checkHealth = async (signal?: AbortSignal): Promise<HealthResult> => {
  const target = apiUrl('/health')
  try {
    const res = await fetch(target, { signal })
    const body = await res.json().catch(() => null) as { db_reachable?: boolean } | null

    // /health stays 200 while the process is alive, so a degraded database is
    // only visible through db_reachable.
    if (body?.db_reachable === false) {
      return { ok: false, detail: 'Backend reachable but its database is unavailable.' }
    }
    if (res.ok) return { ok: true, detail: null }
    return { ok: false, detail: `Backend responded with HTTP ${res.status}.` }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err
    console.error(`Health check against ${target} failed`, err)
    return { ok: false, detail: err instanceof Error ? err.message : 'Backend unreachable.' }
  }
}
