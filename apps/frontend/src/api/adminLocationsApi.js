import { buildApiUrl, readJson } from '../lib/api';

const SERVICE_UNAVAILABLE = 'Unable to reach the admin service. Please try again later.';

async function request(url, options, env) {
  return fetch(buildApiUrl(url, env), {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
}

async function parseResponse(response, env) {
  const data = await readJson(response, env);

  if (!response.ok) {
    const message = data?.error?.message ?? data?.error ?? SERVICE_UNAVAILABLE;
    throw new Error(message);
  }

  return data;
}

// Refresh the short-lived access token using the httpOnly refresh cookie.
// Returns true when the browser received a fresh access token cookie.
async function refreshSession(env) {
  const response = await fetch(buildApiUrl('/api/admin/refresh', env), {
    method: 'POST',
    credentials: 'include',
  });

  return response.ok;
}

async function fetchWithAuth(url, options = {}, env) {
  let response = await request(url, options, env);

  if (response.status === 401) {
    const refreshed = await refreshSession(env);
    if (refreshed) {
      response = await request(url, options, env);
    }
  }

  return parseResponse(response, env);
}

export const adminLocationsApi = {
  getFloors: (env) => fetchWithAuth('/api/admin/locations', {}, env),

  updateFloor: (floorId, data, env) => fetchWithAuth(`/api/admin/locations/${floorId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  }, env),

  resetFloorTranscript: (floorId, env) => fetchWithAuth(`/api/admin/locations/${floorId}/reset`, {
    method: 'POST',
  }, env),

  getDefaultTranscript: (floorId, env) => fetchWithAuth(`/api/admin/locations/${floorId}/transcript/default`, {}, env),

  getStatus: (env) => fetchWithAuth('/api/admin/status', {}, env),

  getSettings: (env) => fetchWithAuth('/api/admin/settings', {}, env),

  updateSettings: (data, env) => fetchWithAuth('/api/admin/settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  }, env),
};
