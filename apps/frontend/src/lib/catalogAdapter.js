import { APP_DATA } from './data';

/**
 * Transforms APP_DATA scenes into the catalog format expected by usePanoramaViewer hook.
 * The hook expects each scene config to have:
 * - tileUrlTemplate: string with {z}, {f}, {y}, {x}, {format} placeholders
 * - geometry: levels array for Marzipano.CubeGeometry
 * - faceSize: number
 * - initialViewParameters: { yaw, pitch, fov }
 * - linkHotspots: array
 * - infoHotspots: array
 * - formatPriority: ['avif', 'webp', 'jpg']
 * - concurrency: number
 * - pinFirstLevel: boolean
 */
export function createCatalogFromAppData() {
  const catalog = {};

  for (const scene of APP_DATA.scenes) {
    catalog[scene.id] = {
      id: scene.id,
      name: scene.name,
      // Tile URL template with a format placeholder so the pipeline can add
      // AVIF/WebP variants without viewer changes. Only JPEG exists today.
      tileUrlTemplate: `/tiles/${scene.id}/{z}/{f}/{y}/{x}.{format}`,
      // Preview image, also resolved through the format placeholder.
      previewUrl: `/tiles/${scene.id}/preview.{format}`,
      // Geometry descriptor consumed by the viewer hook.
      geometry: {
        type: 'cube',
        levels: scene.levels,
      },
      faceSize: scene.faceSize,
      initialViewParameters: scene.initialViewParameters,
      linkHotspots: scene.linkHotspots || [],
      infoHotspots: scene.infoHotspots || [],
      // Progressive format support: JPEG only until the upload pipeline emits
      // AVIF/WebP variants. Extend this list per scene when variants exist.
      formatPriority: ['jpg'],
      concurrency: 4, // Marzipano default; tune only with benchmark data
      pinFirstLevel: true,
    };
  }

  return catalog;
}

// Export the catalog for use in components
export const SCENE_CATALOG = createCatalogFromAppData();

/**
 * Gets the first scene ID for a given floor.
 * This maps floor IDs (like "LG", "UG", "4F") to the first scene on that floor.
 */
export function getFirstSceneIdForFloor(floorId) {
  // Map floor prefixes to scene IDs
  const floorPrefixMap = {
    'LG': '0-lg---1',
    'UG': '5-ug---1',
    '4F': '10-4f---1',
    '5F': '23-5f---1',
    '5M': '27-5m---1',
    '6F': '29-6f---2',
    '7F': '35-7f---2',
    '8F': '42-8f---2',
  };
  return floorPrefixMap[floorId] || '0-lg---1';
}

/**
 * Gets all scene IDs for a given floor.
 */
export function getSceneIdsForFloor(floorId) {
  const floorPrefixMap = {
    'LG': ['0-lg---1', '1-lg---2', '2-lg---3', '3-lg---4', '4-lg---5'],
    'UG': ['5-ug---1', '6-ug---2', '7-ug---3', '8-ug---4', '9-ug---5'],
    '4F': ['10-4f---1', '11-4f---2', '12-4f---3', '13-4f---4', '14-4f---6', '15-4f---7', '16-4f---11', '17-4f---12', '18-4f---14', '19-4f---15', '20-4f---17', '21-4f---18', '22-4f---19'],
    '5F': ['23-5f---1', '24-5f---2', '25-5f---6', '26-5f---7'],
    '5M': ['27-5m---1', '28-5m---2'],
    '6F': ['29-6f---2', '30-6f---5', '31-6f---7', '32-6f---8', '33-6f---10', '34-6f---11'],
    '7F': ['35-7f---2', '36-7f---3', '37-7f---4', '38-7f---5', '39-7f---6', '40-7f---7', '41-7f---8'],
    '8F': ['42-8f---2', '43-8f---3', '44-8f---4', '45-8f---5', '46-8f---6', '47-8f---7'],
  };
  return floorPrefixMap[floorId] || ['0-lg---1'];
}