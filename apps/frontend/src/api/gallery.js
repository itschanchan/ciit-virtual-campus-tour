import { buildApiUrl, readJson } from '../lib/api.js'

function createRequestError(response, payload) {
  const message = payload?.error?.message ?? payload?.message ?? `${response.status} ${response.statusText}`
  const error = new Error(message)
  error.status = response.status
  return error
}

function fetchApi(url, options, env) {
  return fetch(buildApiUrl(url, env), options)
}

export async function fetchGalleries(env) {
  const response = await fetchApi('/api/gallery', {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }, env)
  const payload = await readJson(response, env)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return Array.isArray(payload?.data) ? payload.data : []
}

export async function fetchGallery(locationId, env) {
  const response = await fetchApi(`/api/gallery/${encodeURIComponent(locationId)}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  }, env)
  const payload = await readJson(response, env)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload?.data ?? null
}

export async function saveGallery(locationId, images, env) {
  const response = await fetchApi(`/api/gallery/${encodeURIComponent(locationId)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ images }),
  }, env)
  const payload = await readJson(response, env)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload?.data ?? null
}

export async function deleteGallery(locationId, env) {
  const response = await fetchApi(`/api/gallery/${encodeURIComponent(locationId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }, env)
  const payload = await readJson(response, env)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload
}
