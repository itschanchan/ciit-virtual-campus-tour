/**
 * Diagnostic logging utility for panorama rendering.
 * In development: logs structured events to console.
 * In production: extensible for telemetry integration.
 */

const isDev = import.meta.env.DEV;

/**
 * Emits a diagnostic event.
 * @param {string} event - Event type (e.g., 'tile.request.start', 'scene.created')
 * @param {Object} payload - Event payload with sceneId, format, url, durationMs, error, etc.
 */
export function logDiagnostic(event, payload = {}) {
  const entry = {
    timestamp: Date.now(),
    event,
    ...payload,
  };

  if (isDev) {
    // Structured JSON for easy filtering in console
    console.log(`[DIAG] ${event}`, entry);
  }

  // Future: send to telemetry endpoint in production
  // if (!isDev && window.__panoramaTelemetry) {
  //   window.__panoramaTelemetry.send(entry);
  // }
}

/**
 * Convenience helpers for common event types.
 */
export const diagnostics = {
  viewer: {
    created: () => logDiagnostic('viewer.created'),
    destroyed: () => logDiagnostic('viewer.destroyed'),
  },
  scene: {
    created: (sceneId, cacheSize) => logDiagnostic('scene.created', { sceneId, cacheSize }),
    cached: (sceneId) => logDiagnostic('scene.cached', { sceneId }),
    switched: (from, to) => logDiagnostic('scene.switched', { from, to }),
    destroyed: (sceneId, reason) => logDiagnostic('scene.destroyed', { sceneId, reason }),
    error: (sceneId, message) => logDiagnostic('scene.error', { sceneId, error: message }),
  },
  tile: {
    sourceFormatSelected: (sceneId, format) =>
      logDiagnostic('tile.source.format.selected', { sceneId, format }),
    requestStart: (sceneId, format, url) => logDiagnostic('tile.request.start', { sceneId, format, url }),
    requestComplete: (sceneId, format, url, durationMs, size) =>
      logDiagnostic('tile.request.complete', { sceneId, format, url, durationMs, size }),
    requestError: (sceneId, format, url, error, durationMs) =>
      logDiagnostic('tile.request.error', { sceneId, format, url, error, durationMs }),
    formatFallback: (sceneId, from, to, url) =>
      logDiagnostic('tile.format.fallback', { sceneId, from, to, url }),
  },
  preview: {
    loadStart: (sceneId, url) => logDiagnostic('preview.load.start', { sceneId, url }),
    loadComplete: (sceneId, url, durationMs) =>
      logDiagnostic('preview.load.complete', { sceneId, url, durationMs }),
    loadError: (sceneId, url, error) => logDiagnostic('preview.load.error', { sceneId, url, error }),
  },
  render: {
    complete: (sceneId) => logDiagnostic('render.complete', { sceneId }),
  },
  view: {
    change: (sceneId, yaw, pitch, fov) => logDiagnostic('view.change', { sceneId, yaw, pitch, fov }),
  },
  webgl: {
    contextLost: (sceneId) => logDiagnostic('webgl.context.lost', { sceneId }),
    contextRestored: (sceneId) => logDiagnostic('webgl.context.restored', { sceneId }),
  },
  resize: (sceneId) => logDiagnostic('resize', { sceneId }),
};