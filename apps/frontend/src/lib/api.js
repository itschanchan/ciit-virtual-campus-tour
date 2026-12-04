/**
 * Normalize a raw API base URL by trimming whitespace and removing trailing slashes.
 * @param {string} raw - Raw value from environment or config
 * @returns {string} Normalized URL or empty string if input is empty
 */
export function normalizeApiBaseUrl(raw) {
  if (!raw) {
    return ''
  }
  return raw.trim().replace(/\/+$/, '')
}

/**
 * Validate that a production API base URL is present and uses HTTPS.
 * @param {string} url - Normalized API base URL
 * @param {object} env - Environment object with VERCEL flag (for tests)
 * @throws {Error} If validation fails
 */
export function validateProductionApiBaseUrl(url, env = {}) {
  if (!url) {
    throw new Error('VITE_API_BASE_URL is required for production builds. Set it in your deployment environment.')
  }
  if (!url.startsWith('https://')) {
    throw new Error('VITE_API_BASE_URL must use HTTPS in production.')
  }
  // Vercel sets VERCEL=1 during builds
  if (env.VERCEL === '1' && !url.startsWith('https://')) {
    throw new Error('VITE_API_BASE_URL must use HTTPS for Vercel production deployments.')
  }
}

/**
 * Safely read and parse a response body as JSON.
 * Returns the parsed object on success, or null for non-JSON, empty, or malformed bodies.
 * @param {Response} response - Fetch Response object
 * @returns {Promise<object|null>} Parsed JSON or null
 */
export async function readJson(response) {
  try {
    const text = await response.text()
    if (!text) {
      return null
    }
    return JSON.parse(text)
  } catch {
    return null
  }
}

/**
 * Returns the API base URL for making requests to the backend.
 * In development and test, this returns an empty string to use the Vite proxy / relative paths.
 * In production, it should be set via VITE_API_BASE_URL environment variable.
 * @param {object} [env] - Optional environment object for tests (e.g., { VITE_API_BASE_URL, DEV, MODE })
 */
export function getApiBaseUrl(env = import.meta.env) {
  // Vite exposes env vars on import.meta.env
  // VITE_API_BASE_URL should be set in production (e.g., https://your-backend.railway.app)
  const baseUrl = normalizeApiBaseUrl(env.VITE_API_BASE_URL)

  // In development or test, use relative paths which are proxied by Vite
  if (!baseUrl || env.DEV || env.MODE === 'test') {
    return ''
  }

  return baseUrl
}

/**
 * Build a full API URL from a path.
 * @param {string} path - API path starting with /
 * @param {object} [env] - Optional environment object for tests
 * @returns {string} Full URL for the API endpoint
 */
export function buildApiUrl(path, env = import.meta.env) {
  const baseUrl = getApiBaseUrl(env)
  if (!baseUrl) {
    return path // Use relative path in development (proxied by Vite)
  }
  return `${baseUrl}${path}`
}