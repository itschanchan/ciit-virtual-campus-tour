const cache = new Map()

function isApiTranscriptUrl(src) {
  return src && src.startsWith('/api/public/transcripts/')
}

async function loadTranscript(src) {
  if (!src) {
    return null
  }

  if (cache.has(src)) {
    return cache.get(src)
  }

  try {
    const response = await fetch(src)

    if (!response.ok) {
      return null
    }

    let text
    if (isApiTranscriptUrl(src)) {
      const data = await response.json()
      text = data.transcript ?? ''
    } else {
      text = await response.text()
    }

    const trimmed = text.trim()

    if (!trimmed) {
      return null
    }

    cache.set(src, trimmed)
    return trimmed
  } catch {
    return null
  }
}

function clearTranscriptCache() {
  cache.clear()
}

export { loadTranscript, clearTranscriptCache }
