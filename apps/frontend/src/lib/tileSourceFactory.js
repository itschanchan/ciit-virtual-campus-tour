import { diagnostics } from './diagnostics.js';

// Only JPEG tiles exist today. The pipeline can add AVIF/WebP variants later
// without touching this module: set formatPriority on the scene config.
const DEFAULT_FORMAT_PRIORITY = ['jpg'];
const DEFAULT_CONCURRENCY = 4;

const FORMAT_MIME_TYPES = {
  avif: 'image/avif',
  webp: 'image/webp',
  jpg: 'image/jpeg',
};

/**
 * Reads the Marzipano global lazily. Reading it at module load breaks when the
 * vendor script loads after this module (and in tests).
 */
function getMarzipano() {
  const marzipano = typeof window !== 'undefined' ? window.Marzipano : null;
  if (!marzipano) {
    throw new Error('Marzipano global is not available');
  }
  return marzipano;
}

/**
 * Checks whether the browser can encode the given image format.
 * Canvas falls back to PNG for unsupported formats, which makes this a safe
 * synchronous probe. It is conservative for AVIF, so keep JPEG last.
 */
function supportsFormat(format) {
  // JPEG is the guaranteed fallback and always ships in the pipeline.
  if (format === 'jpg') {
    return true;
  }

  const mime = FORMAT_MIME_TYPES[format];
  if (!mime) {
    return false;
  }

  try {
    const canvas = document.createElement('canvas');
    if (typeof canvas.toDataURL !== 'function') {
      return false;
    }
    return canvas.toDataURL(mime).startsWith(`data:${mime}`);
  } catch {
    // jsdom and older browsers may not implement canvas encoding.
    return false;
  }
}

/**
 * Picks the first supported format from the priority list.
 * @param {string[]} priority - Format priority array
 * @returns {string} Selected format ('avif', 'webp', or 'jpg')
 */
export function detectBestFormat(priority = DEFAULT_FORMAT_PRIORITY) {
  for (const format of priority) {
    if (supportsFormat(format)) {
      return format;
    }
  }
  return 'jpg';
}

/**
 * Creates a Marzipano ImageUrlSource with format negotiation, concurrency
 * tuning, preview support, and diagnostic logging.
 *
 * @param {Object} sceneConfig - Scene configuration from the catalog
 * @param {string} sceneConfig.id - Scene ID
 * @param {string} sceneConfig.tileUrlTemplate - Template with {z},{f},{y},{x},{format}
 * @param {string} [sceneConfig.previewUrl] - Preview image template
 * @param {string[]} [sceneConfig.formatPriority] - Format preference order
 * @param {number} [sceneConfig.concurrency] - Max simultaneous tile requests
 * @returns {Marzipano.ImageUrlSource} Configured tile source
 */
export function createTileSource(sceneConfig) {
  const Marzipano = getMarzipano();
  const { id: sceneId, tileUrlTemplate, previewUrl, formatPriority, concurrency } =
    sceneConfig;

  const priority =
    formatPriority && formatPriority.length > 0
      ? formatPriority
      : DEFAULT_FORMAT_PRIORITY;
  const selectedFormat = detectBestFormat(priority);
  const resolvedTemplate = tileUrlTemplate.replace('{format}', selectedFormat);

  const sourceOptions = {
    concurrency: concurrency ?? DEFAULT_CONCURRENCY,
  };

  // cubeMapPreviewUrl belongs to ImageUrlSource options, not createScene().
  if (previewUrl) {
    sourceOptions.cubeMapPreviewUrl = previewUrl.replace('{format}', selectedFormat);
  }

  const source = Marzipano.ImageUrlSource.fromString(
    resolvedTemplate,
    sourceOptions,
  );

  source.selectedFormat = selectedFormat;
  source.formatPriority = priority;
  source.sceneId = sceneId;

  diagnostics.tile.sourceFormatSelected(sceneId, selectedFormat);

  return source;
}
