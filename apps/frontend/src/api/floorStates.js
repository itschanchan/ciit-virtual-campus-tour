import { buildApiUrl, readJson } from '../lib/api';

export async function fetchFloorStates(env) {
  const response = await fetch(buildApiUrl('/api/locations', env));

  if (!response.ok) {
    const payload = await readJson(response, env)
    throw new Error(payload?.error?.message ?? 'Failed to load floor availability.')
  }

  return readJson(response, env)
}
