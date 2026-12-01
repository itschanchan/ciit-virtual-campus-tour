const STORAGE_OPEN_KEY = 'ciit_transcript_open'
const SCROLL_KEY_PREFIX = 'ciit_transcript_scroll_'

function readTranscriptOpen() {
  if (typeof window === 'undefined') {
    return false
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_OPEN_KEY)

    if (!raw) {
      return false
    }

    const parsed = JSON.parse(raw)

    return parsed === true
  } catch {
    return false
  }
}

function writeTranscriptOpen(open) {
  if (typeof window === 'undefined') {
    return
  }

  try {
    window.localStorage.setItem(STORAGE_OPEN_KEY, JSON.stringify(Boolean(open)))
  } catch {
    // Persistence is optional; blocked storage must not break the tour.
  }
}

function readTranscriptScroll(floor) {
  if (typeof window === 'undefined' || !floor) {
    return 0
  }

  try {
    const raw = window.localStorage.getItem(`${SCROLL_KEY_PREFIX}${floor}`)

    if (!raw) {
      return 0
    }

    const parsed = JSON.parse(raw)

    if (typeof parsed !== 'number' || !Number.isFinite(parsed) || parsed < 0) {
      return 0
    }

    return parsed
  } catch {
    return 0
  }
}

function writeTranscriptScroll(floor, scrollTop) {
  if (typeof window === 'undefined' || !floor) {
    return
  }

  try {
    const value = Number.isFinite(scrollTop) && scrollTop >= 0 ? scrollTop : 0
    window.localStorage.setItem(`${SCROLL_KEY_PREFIX}${floor}`, JSON.stringify(value))
  } catch {
    // Persistence is optional; blocked storage must not break the tour.
  }
}

function clearTranscriptScroll(floor) {
  if (typeof window === 'undefined' || !floor) {
    return
  }

  try {
    window.localStorage.removeItem(`${SCROLL_KEY_PREFIX}${floor}`)
  } catch {
    // Clearing is best effort when storage is blocked.
  }
}

export {
  STORAGE_OPEN_KEY,
  SCROLL_KEY_PREFIX,
  readTranscriptOpen,
  writeTranscriptOpen,
  readTranscriptScroll,
  writeTranscriptScroll,
  clearTranscriptScroll,
}