/**
 * Returns the API base URL for making requests to the backend.
 * In development and test, this returns an empty string to use the Vite proxy / relative paths.
 * In production, it should be set via VITE_API_BASE_URL environment variable.
 */
export function getApiBaseUrl() {
  // Vite exposes env vars on import.meta.env
  // VITE_API_BASE_URL should be set in production (e.g., https://your-backend.railway.app)
  const baseUrl = import.meta.env.VITE_API_BASE_URL

  // In development or test, use relative paths which are proxied by Vite
  if (!baseUrl || import.meta.env.DEV || import.meta.env.MODE === 'test') {
    return ''
  }

  // Ensure no trailing slash
  return baseUrl.replace(/\/$/, '')
}

/**
 * Build a full API URL from a path.
 * @param {string} path - API path starting with /
 * @returns {string} Full URL for the API endpoint
 */
export function buildApiUrl(path) {
  const baseUrl = getApiBaseUrl()
  if (!baseUrl) {
    return path // Use relative path in development (proxied by Vite)
  }
  return `${baseUrl}${path}`
}