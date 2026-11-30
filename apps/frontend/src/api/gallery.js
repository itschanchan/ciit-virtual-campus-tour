async function readPayload(response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

function createRequestError(response, payload) {
  const message = payload?.message ?? `${response.status} ${response.statusText}`
  const error = new Error(message)
  error.status = response.status
  return error
}

export async function fetchGalleries() {
  const response = await fetch('/api/gallery', {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return Array.isArray(payload?.data) ? payload.data : []
}

export async function fetchGallery(locationId) {
  const response = await fetch(`/api/gallery/${encodeURIComponent(locationId)}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload?.data ?? null
}

export async function saveGallery(locationId, images) {
  const response = await fetch(`/api/gallery/${encodeURIComponent(locationId)}`, {
    method: 'PUT',
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ images }),
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload?.data ?? null
}

export async function deleteGallery(locationId) {
  const response = await fetch(`/api/gallery/${encodeURIComponent(locationId)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  const payload = await readPayload(response)

  if (!response.ok) {
    throw createRequestError(response, payload)
  }

  return payload
}
