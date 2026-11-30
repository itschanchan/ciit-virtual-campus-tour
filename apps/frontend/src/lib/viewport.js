export function isCompactViewport() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia('(max-width: 1023px)').matches
}

// Matches the `narrow` breakpoint (43.75rem / 700px) used in index.css.
// On these widths the sidebar spans the full screen and covers overlays.
export function isNarrowViewport() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia('(max-width: 700px)').matches
}
