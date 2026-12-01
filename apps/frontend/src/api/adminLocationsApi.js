import { buildApiUrl } from '../lib/api';

async function request(url, options) {
  return fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}

async function parseResponse(response) {
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || data.error || 'Request failed');
  }

  return data;
}

// Refresh the short-lived access token using the httpOnly refresh cookie.
// Returns true when the browser received a fresh access token cookie.
async function refreshSession() {
  const response = await fetch(buildApiUrl('/api/admin/refresh'), {
    method: 'POST',
    credentials: 'include',
  });

  return response.ok;
}

async function fetchWithAuth(url, options = {}) {
  let response = await request(url, options);

  if (response.status === 401) {
    const refreshed = await refreshSession();
    if (refreshed) {
      response = await request(url, options);
    }
  }

  return parseResponse(response);
}

export const adminLocationsApi = {
  getFloors: () => fetchWithAuth(buildApiUrl('/api/admin/locations')),

  updateFloor: (floorId, data) => fetchWithAuth(buildApiUrl(`/api/admin/locations/${floorId}`), {
    method: 'PUT',
    body: JSON.stringify(data),
  }),

  resetFloorTranscript: (floorId) => fetchWithAuth(buildApiUrl(`/api/admin/locations/${floorId}/reset`), {
    method: 'POST',
  }),

  getDefaultTranscript: (floorId) => fetchWithAuth(buildApiUrl(`/api/admin/locations/${floorId}/transcript/default`)),

  getStatus: () => fetchWithAuth(buildApiUrl('/api/admin/status')),

  getSettings: () => fetchWithAuth(buildApiUrl('/api/admin/settings')),

  updateSettings: (data) => fetchWithAuth(buildApiUrl('/api/admin/settings'), {
    method: 'PUT',
    body: JSON.stringify(data),
  }),
};
