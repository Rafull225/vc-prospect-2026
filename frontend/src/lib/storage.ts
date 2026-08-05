export const readJSON = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch (err) {
    console.error(`Could not read "${key}" from localStorage`, err)
    return fallback
  }
}

/** Returns false when the value could not be persisted, so callers can warn the user. */
export const writeJSON = (key: string, value: unknown): boolean => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch (err) {
    console.error(`Could not persist "${key}" to localStorage`, err)
    return false
  }
}
