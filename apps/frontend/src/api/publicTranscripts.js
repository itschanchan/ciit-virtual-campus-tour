import { buildApiUrl, readJson } from '../lib/api';

export async function fetchTranscript(floorId, env) {
  const response = await fetch(buildApiUrl(`/api/public/transcripts/${floorId}`, env));

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    const payload = await readJson(response, env)
    throw new Error(payload?.error?.message ?? 'Failed to load transcript.')
  }

  const data = await readJson(response, env);
  return data?.transcript ?? null;
}

export async function fetchAllTranscripts(env) {
  const response = await fetch(buildApiUrl('/api/public/transcripts', env));

  if (!response.ok) {
    const payload = await readJson(response, env)
    throw new Error(payload?.error?.message ?? 'Failed to load transcripts.')
  }

  const data = await readJson(response, env);
  return data?.transcripts ?? [];
}