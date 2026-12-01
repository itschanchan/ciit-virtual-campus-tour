import { buildApiUrl } from '../lib/api';

export async function fetchFloorStates() {
  const response = await fetch(buildApiUrl('/api/locations'));

  if (!response.ok) {
    throw new Error('Failed to load floor availability.');
  }

  return response.json();
}
