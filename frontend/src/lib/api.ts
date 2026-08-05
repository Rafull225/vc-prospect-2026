const DEFAULT_API_URL = 'http://localhost:8000'

export const API_BASE_URL: string =
  (import.meta.env.VITE_API_URL as string | undefined) || DEFAULT_API_URL

export const apiUrl = (path: string): string => `${API_BASE_URL}${path}`

export const checkHealth = async (): Promise<boolean> => {
  try {
    const res = await fetch(apiUrl('/health'))
    return res.ok
  } catch {
    return false
  }
}
