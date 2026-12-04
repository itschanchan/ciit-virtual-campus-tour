import { buildApiUrl, readJson } from '../lib/api.js'

function fetchApi(url, options, env) {
  return fetch(buildApiUrl(url, env), options)
}

export async function fetchHealth({ signal, fetchImpl = globalThis.fetch, env } = {}) {
  if (typeof fetchImpl !== 'function') {
    throw new Error('Fetch is not available.')
  }

  const response = await fetchImpl(buildApiUrl('/api/health', env), {
    signal,
    headers: { Accept: 'application/json' },
  })

  if (!response.ok) {
    throw new Error('Backend status is unavailable.')
  }

  return readJson(response, env)
}

export async function fetchAnalyticsSummary(range, options = {}) {
  const { signal, env } = options
  const response = await fetchApi('/api/analytics/summary?range=' + range, {
    method: 'GET',
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  }, env)

  if (!response.ok) {
    const payload = await readJson(response, env)
    if (response.status === 401) {
      const err = new Error('unauthorised')
      err.code = 'unauthorised'
      throw err
    }
    const message = payload?.error?.message ?? `${response.status} ${response.statusText}`
    const err = new Error(message)
    err.code = 'server-error'
    throw err
  }

  return readJson(response, env)
}

export async function checkBackendStatus(options) {
  try {
    return await fetchHealth(options)
  } catch {
    return null
  }
}
