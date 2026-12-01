import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  readTranscriptOpen,
  writeTranscriptOpen,
  readTranscriptScroll,
  writeTranscriptScroll,
  clearTranscriptScroll,
} from '../lib/transcriptStorage'

const OPEN_KEY = 'ciit_transcript_open'
const SCROLL_PREFIX = 'ciit_transcript_scroll_'

afterEach(() => {
  try {
    window.localStorage.clear()
  } catch {
    // ignore
  }
  vi.restoreAllMocks()
})

describe('transcriptStorage', () => {
  describe('readTranscriptOpen', () => {
    it('returns false when no key exists', () => {
      expect(readTranscriptOpen()).toBe(false)
    })

    it('returns false for invalid JSON', () => {
      window.localStorage.setItem(OPEN_KEY, '{not json')
      expect(readTranscriptOpen()).toBe(false)
    })

    it('returns false for non-boolean value', () => {
      window.localStorage.setItem(OPEN_KEY, '"not a boolean"')
      expect(readTranscriptOpen()).toBe(false)
    })

    it('returns true when stored as true', () => {
      window.localStorage.setItem(OPEN_KEY, 'true')
      expect(readTranscriptOpen()).toBe(true)
    })

    it('returns false when stored as false', () => {
      window.localStorage.setItem(OPEN_KEY, 'false')
      expect(readTranscriptOpen()).toBe(false)
    })

    it('does not throw when storage throws', () => {
      const getItem = window.localStorage.getItem.bind(window.localStorage)
      vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => readTranscriptOpen()).not.toThrow()
      expect(readTranscriptOpen()).toBe(false)
      window.localStorage.getItem = getItem
    })

  it('is no-op when window is undefined (read)', () => {
    const originalWindow = globalThis.window
    // @ts-ignore
    delete globalThis.window
    expect(readTranscriptOpen()).toBe(false)
    globalThis.window = originalWindow
  })
  })

  describe('writeTranscriptOpen', () => {
    it('writes and reads boolean true', () => {
      writeTranscriptOpen(true)
      expect(readTranscriptOpen()).toBe(true)
    })

    it('writes and reads boolean false', () => {
      writeTranscriptOpen(false)
      expect(readTranscriptOpen()).toBe(false)
    })

    it('normalizes truthy value to true', () => {
      writeTranscriptOpen(1)
      expect(readTranscriptOpen()).toBe(true)
    })

    it('normalizes falsy value to false', () => {
      writeTranscriptOpen(0)
      expect(readTranscriptOpen()).toBe(false)
    })

    it('does not throw when storage throws on write', () => {
      const setItem = window.localStorage.setItem.bind(window.localStorage)
      vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => writeTranscriptOpen(true)).not.toThrow()
      window.localStorage.setItem = setItem
    })

    it('is no-op when window is undefined', () => {
      // Simulate SSR by temporarily removing window
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(() => writeTranscriptOpen(true)).not.toThrow()
      globalThis.window = originalWindow
    })
  })

  describe('readTranscriptScroll', () => {
    it('returns 0 when no key exists', () => {
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('returns 0 for empty floor label', () => {
      expect(readTranscriptScroll('')).toBe(0)
    })

    it('returns 0 for invalid JSON', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, '{not json')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('returns 0 for non-numeric value', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, '"not a number"')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('returns 0 for negative value', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, '-100')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('returns positive number when stored', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, '150')
      expect(readTranscriptScroll('LG')).toBe(150)
    })

    it('returns 0 for NaN', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, 'NaN')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('returns 0 for Infinity', () => {
      window.localStorage.setItem(`${SCROLL_PREFIX}LG`, 'Infinity')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('does not throw when storage throws', () => {
      const getItem = window.localStorage.getItem.bind(window.localStorage)
      vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => readTranscriptScroll('LG')).not.toThrow()
      expect(readTranscriptScroll('LG')).toBe(0)
      window.localStorage.getItem = getItem
    })
  })

  describe('writeTranscriptScroll', () => {
    it('writes and reads scroll position', () => {
      writeTranscriptScroll('LG', 200)
      expect(readTranscriptScroll('LG')).toBe(200)
    })

    it('normalizes negative to 0', () => {
      writeTranscriptScroll('LG', -50)
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('normalizes NaN to 0', () => {
      writeTranscriptScroll('LG', NaN)
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('normalizes Infinity to 0', () => {
      writeTranscriptScroll('LG', Infinity)
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('is no-op for empty floor label', () => {
      writeTranscriptScroll('', 100)
      expect(readTranscriptScroll('')).toBe(0)
    })

    it('does not throw when storage throws on write', () => {
      const setItem = window.localStorage.setItem.bind(window.localStorage)
      vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => writeTranscriptScroll('LG', 100)).not.toThrow()
      window.localStorage.setItem = setItem
    })

    it('is no-op when window is undefined', () => {
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(() => writeTranscriptScroll('LG', 100)).not.toThrow()
      globalThis.window = originalWindow
    })
  })

  describe('clearTranscriptScroll', () => {
    it('removes the scroll entry', () => {
      writeTranscriptScroll('LG', 200)
      clearTranscriptScroll('LG')
      expect(readTranscriptScroll('LG')).toBe(0)
    })

    it('is no-op for empty floor label', () => {
      expect(() => clearTranscriptScroll('')).not.toThrow()
    })

    it('does not throw when storage throws', () => {
      const removeItem = window.localStorage.removeItem.bind(window.localStorage)
      vi.spyOn(window.localStorage, 'removeItem').mockImplementation(() => {
        throw new Error('QuotaExceededError')
      })
      expect(() => clearTranscriptScroll('LG')).not.toThrow()
      window.localStorage.removeItem = removeItem
    })
  })

  describe('per-floor isolation', () => {
    it('scroll positions are independent per floor', () => {
      writeTranscriptScroll('LG', 100)
      writeTranscriptScroll('UG', 200)
      writeTranscriptScroll('1F', 300)

      expect(readTranscriptScroll('LG')).toBe(100)
      expect(readTranscriptScroll('UG')).toBe(200)
      expect(readTranscriptScroll('1F')).toBe(300)
    })

    it('open flag is shared and independent of scroll', () => {
      writeTranscriptOpen(true)
      writeTranscriptScroll('LG', 100)
      writeTranscriptScroll('UG', 200)

      expect(readTranscriptOpen()).toBe(true)
      expect(readTranscriptScroll('LG')).toBe(100)
      expect(readTranscriptScroll('UG')).toBe(200)
    })

    it('writing open flag does not affect scroll', () => {
      writeTranscriptScroll('LG', 100)
      writeTranscriptOpen(false)

      expect(readTranscriptScroll('LG')).toBe(100)
      expect(readTranscriptOpen()).toBe(false)
    })

    it('writing scroll does not affect open flag', () => {
      writeTranscriptOpen(true)
      writeTranscriptScroll('LG', 200)

      expect(readTranscriptOpen()).toBe(true)
      expect(readTranscriptScroll('LG')).toBe(200)
    })
  })

  describe('SSR guard', () => {
    it('readTranscriptOpen returns false without window', () => {
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(readTranscriptOpen()).toBe(false)
      globalThis.window = originalWindow
    })

    it('readTranscriptScroll returns 0 without window', () => {
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(readTranscriptScroll('LG')).toBe(0)
      globalThis.window = originalWindow
    })

    it('writeTranscriptOpen is no-op without window', () => {
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(() => writeTranscriptOpen(true)).not.toThrow()
      globalThis.window = originalWindow
    })

    it('writeTranscriptScroll is no-op without window', () => {
      const originalWindow = globalThis.window
      // @ts-ignore
      delete globalThis.window
      expect(() => writeTranscriptScroll('LG', 100)).not.toThrow()
      globalThis.window = originalWindow
    })
  })
})