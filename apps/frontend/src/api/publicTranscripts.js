import { buildApiUrl } from '../lib/api';

export async function fetchTranscript(floorId) {
  const response = await fetch(buildApiUrl(`/api/public/transcripts/${floorId}`));

  if (!response.ok) {
    if (response.status === 404) {
      return null;
    }
    throw new Error('Failed to load transcript.');
  }

  const data = await response.json();
  return data.transcript;
}

export async function fetchAllTranscripts() {
  const response = await fetch(buildApiUrl('/api/public/transcripts'));

  if (!response.ok) {
    throw new Error('Failed to load transcripts.');
  }

  const data = await response.json();
  return data.transcripts;
}