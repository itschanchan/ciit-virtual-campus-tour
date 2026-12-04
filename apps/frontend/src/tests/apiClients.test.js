import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { fetchGalleries } from '../api/gallery.js'
import {
  fetchHealth,
  fetchAnalyticsSummary,
  checkBackendStatus,
} from '../api/client.js'
import { adminLocationsApi } from '../api/adminLocationsApi.js'
import { fetchTranscript } from '../api/publicTranscripts.js'
import { fetchFloorStates } from '../api/floorStates.js'

const prodEnv = { VITE_API_BASE_URL: 'https://api.example.com', DEV: false, MODE: 'production' }

beforeEach(() => {
  vi.resetModules()
})

afterEach(() => {
  vi.unstubAllEnvs()
})

function makeJsonResponse(data, ok = true) {
  return {
    ok,
    text: async () => JSON.stringify(data),
    json: async () => data,
  }
}

function makeHtml404() {
  return {
    ok: false,
    status: 404,
    text: async () => '<!DOCTYPE html><html><body>The page cannot be found</body></html>',
    json: async () => { throw new Error('Unexpected token') },
  }
}

describe('gallery API', () => {
  it('uses buildApiUrl for request URLs in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toBe('https://api.example.com/api/gallery')
      return makeJsonResponse({ data: [] })
    })
    globalThis.fetch = fetchMock

    await fetchGalleries(prodEnv)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('handles HTML 404 response gracefully', async () => {
    const fetchMock = vi.fn(async () => makeHtml404())
    globalThis.fetch = fetchMock

    await expect(fetchGalleries(prodEnv)).rejects.toThrow()
  })
})

describe('client API (health & analytics)', () => {
  it('uses buildApiUrl for health check in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toBe('https://api.example.com/api/health')
      return makeJsonResponse({ status: 'ok' })
    })
    globalThis.fetch = fetchMock

    await fetchHealth({ env: prodEnv })
    expect(fetchMock).toHaveBeenCalled()
  })

  it('uses buildApiUrl for analytics summary in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toContain('https://api.example.com/api/analytics/summary')
      return makeJsonResponse({})
    })
    globalThis.fetch = fetchMock

    await fetchAnalyticsSummary('7d', { env: prodEnv })
    expect(fetchMock).toHaveBeenCalled()
  })

  it('checkBackendStatus returns null on failure', async () => {
    const fetchMock = vi.fn(async () => makeHtml404())
    globalThis.fetch = fetchMock

    const result = await checkBackendStatus({ env: prodEnv })
    expect(result).toBeNull()
  })
})

describe('adminLocationsApi', () => {
  it('uses buildApiUrl for getFloors in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toBe('https://api.example.com/api/admin/locations')
      return makeJsonResponse({ data: { floors: [] } })
    })
    globalThis.fetch = fetchMock

    await adminLocationsApi.getFloors(prodEnv)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('handles non-JSON response gracefully', async () => {
    const fetchMock = vi.fn(async () => makeHtml404())
    globalThis.fetch = fetchMock

    await expect(adminLocationsApi.getFloors(prodEnv)).rejects.toThrow(/unable to reach the admin service/i)
  })
})

describe('publicTranscripts API', () => {
  it('uses buildApiUrl for fetchTranscript in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toBe('https://api.example.com/api/public/transcripts/LG')
      return makeJsonResponse({ transcript: 'test' })
    })
    globalThis.fetch = fetchMock

    await fetchTranscript('LG', prodEnv)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('returns null for 404 transcript', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 404,
      text: async () => '{"error":"Not found"}',
      json: async () => ({ error: 'Not found' }),
    }))
    globalThis.fetch = fetchMock

    const result = await fetchTranscript('LG', prodEnv)
    expect(result).toBeNull()
  })

  it('handles non-JSON response gracefully', async () => {
    const fetchMock = vi.fn(async () => ({
      ok: false,
      status: 500,
      text: async () => '<!DOCTYPE html><html><body>Server Error</body></html>',
      json: async () => { throw new Error('Unexpected token') },
    }))
    globalThis.fetch = fetchMock

    await expect(fetchTranscript('LG', prodEnv)).rejects.toThrow()
  })
})

describe('floorStates API', () => {
  it('uses buildApiUrl for fetchFloorStates in production', async () => {
    const fetchMock = vi.fn(async (url) => {
      expect(url).toBe('https://api.example.com/api/locations')
      return makeJsonResponse({ floors: [] })
    })
    globalThis.fetch = fetchMock

    await fetchFloorStates(prodEnv)
    expect(fetchMock).toHaveBeenCalled()
  })

  it('handles non-JSON response gracefully', async () => {
    const fetchMock = vi.fn(async () => makeHtml404())
    globalThis.fetch = fetchMock

    await expect(fetchFloorStates(prodEnv)).rejects.toThrow(/failed to load floor availability/i)
  })
})