import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  getApiBaseUrl,
  buildApiUrl,
  normalizeApiBaseUrl,
  validateProductionApiBaseUrl,
  readJson,
} from '../lib/api.js'

describe('api helpers', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  describe('normalizeApiBaseUrl', () => {
    it('removes trailing slash', () => {
      expect(normalizeApiBaseUrl('https://api.example.com/')).toBe('https://api.example.com')
    })

    it('removes multiple trailing slashes', () => {
      expect(normalizeApiBaseUrl('https://api.example.com///')).toBe('https://api.example.com')
    })

    it('trims whitespace', () => {
      expect(normalizeApiBaseUrl('  https://api.example.com  ')).toBe('https://api.example.com')
    })

    it('handles empty string', () => {
      expect(normalizeApiBaseUrl('')).toBe('')
    })

    it('returns unchanged for clean URL', () => {
      expect(normalizeApiBaseUrl('https://api.example.com')).toBe('https://api.example.com')
    })
  })

  describe('validateProductionApiBaseUrl', () => {
    it('throws when missing', () => {
      expect(() => validateProductionApiBaseUrl('', {})).toThrow('VITE_API_BASE_URL')
    })

    it('throws when not HTTPS', () => {
      expect(() => validateProductionApiBaseUrl('http://api.example.com', {})).toThrow('HTTPS')
    })

    it('throws for non-https scheme', () => {
      expect(() => validateProductionApiBaseUrl('ftp://api.example.com', {})).toThrow('HTTPS')
    })

    it('accepts valid HTTPS URL', () => {
      expect(() => validateProductionApiBaseUrl('https://api.example.com', {})).not.toThrow()
    })

    it('accepts HTTPS URL with port', () => {
      expect(() => validateProductionApiBaseUrl('https://api.example.com:8443', {})).not.toThrow()
    })
  })

  describe('readJson', () => {
    it('parses valid JSON', async () => {
      const response = {
        ok: true,
        text: vi.fn().mockResolvedValue('{"status":"ok"}'),
      }
      const result = await readJson(response)
      expect(result).toEqual({ status: 'ok' })
    })

    it('returns null for HTML 404 body', async () => {
      const response = {
        ok: false,
        status: 404,
        text: vi.fn().mockResolvedValue('<!DOCTYPE html><html>The page cannot be found</html>'),
      }
      const result = await readJson(response)
      expect(result).toBeNull()
    })

    it('returns null for empty body', async () => {
      const response = {
        ok: false,
        status: 500,
        text: vi.fn().mockResolvedValue(''),
      }
      const result = await readJson(response)
      expect(result).toBeNull()
    })

    it('returns null for malformed JSON', async () => {
      const response = {
        ok: false,
        status: 500,
        text: vi.fn().mockResolvedValue('not json at all'),
      }
      const result = await readJson(response)
      expect(result).toBeNull()
    })

    it('returns null for JSON with parse error', async () => {
      const response = {
        ok: true,
        text: vi.fn().mockResolvedValue('{ invalid json }'),
      }
      const result = await readJson(response)
      expect(result).toBeNull()
    })
  })

  describe('getApiBaseUrl backward compatibility', () => {
    it('returns empty string when VITE_API_BASE_URL is empty', () => {
      const testEnv = { VITE_API_BASE_URL: '', DEV: true, MODE: 'development' }
      expect(getApiBaseUrl(testEnv)).toBe('')
    })

    it('returns empty string in test mode', () => {
      const testEnv = { VITE_API_BASE_URL: '', DEV: false, MODE: 'test' }
      expect(getApiBaseUrl(testEnv)).toBe('')
    })

    it('returns normalized URL in production with VITE_API_BASE_URL', () => {
      const testEnv = { VITE_API_BASE_URL: 'https://api.example.com/', DEV: false, MODE: 'production' }
      expect(getApiBaseUrl(testEnv)).toBe('https://api.example.com')
    })
  })

  describe('buildApiUrl backward compatibility', () => {
    it('returns relative path in development', () => {
      const testEnv = { VITE_API_BASE_URL: '', DEV: true, MODE: 'development' }
      expect(buildApiUrl('/api/admin/login', testEnv)).toBe('/api/admin/login')
    })

    it('returns full URL in production', () => {
      const testEnv = { VITE_API_BASE_URL: 'https://api.example.com', DEV: false, MODE: 'production' }
      expect(buildApiUrl('/api/admin/login', testEnv)).toBe('https://api.example.com/api/admin/login')
    })
  })
})