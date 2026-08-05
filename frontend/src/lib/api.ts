const DEFAULT_API_URL = 'http://localhost:8000'

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API_URL

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`

export interface HealthResult {
  ok: boolean
  /** Why the check failed; null when healthy. */
  detail: string | null
}

export const checkHealth = async (signal?: AbortSignal): Promise<HealthResult> => {
  const target = apiUrl('/health')
  try {
    const res = await fetch(target, { signal })
    if (res.ok) return { ok: true, detail: null }

    const body = await res.json().catch(() => null) as { db_reachable?: boolean } | null
    return {
      ok: false,
      detail: body?.db_reachable === false
        ? `Backend reachable but its database is unavailable (HTTP ${res.status}).`
        : `Backend responded with HTTP ${res.status}.`,
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err
    console.error(`Health check against ${target} failed`, err)
    return { ok: false, detail: err instanceof Error ? err.message : 'Backend unreachable.' }
  }
}
