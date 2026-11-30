import { useEffect, useRef, useState, useCallback } from 'react';
import { createTileSource } from '../lib/tileSourceFactory';
import { diagnostics } from '../lib/diagnostics';

const MAX_CACHED_SCENES = 5;
const VIEW_CHANGE_THROTTLE_MS = 50;

/**
 * Reads the Marzipano global lazily so the viewer still works when the vendor
 * script is evaluated after this module (and in tests).
 */
function readMarzipanoGlobal() {
  return typeof window !== 'undefined' ? window.Marzipano : null;
}

function getMarzipano() {
  const marzipano = readMarzipanoGlobal();
  if (!marzipano) {
    throw new Error('Marzipano global is not available');
  }
  return marzipano;
}

/**
 * LRU cache for created scenes. Bounded so GPU memory stays predictable.
 */
class SceneCache {
  constructor(maxSize = MAX_CACHED_SCENES) {
    this.maxSize = maxSize;
    this.cache = new Map();
    this.accessOrder = new Set();
  }

  get(key) {
    if (!this.cache.has(key)) {
      return undefined;
    }
    this.accessOrder.delete(key);
    this.accessOrder.add(key);
    return this.cache.get(key);
  }

  set(key, value) {
    let evicted = null;
    if (this.cache.size >= this.maxSize && !this.cache.has(key)) {
      evicted = this.evictLRU();
    }
    this.cache.set(key, value);
    this.accessOrder.add(key);
    return evicted;
  }

  evictLRU() {
    const lruKey = this.accessOrder.values().next().value;
    if (lruKey === undefined) {
      return null;
    }
    this.accessOrder.delete(lruKey);
    const entry = this.cache.get(lruKey);
    this.cache.delete(lruKey);
    return entry;
  }

  forEach(callback) {
    this.cache.forEach(callback);
  }

  get size() {
    return this.cache.size;
  }

  clear() {
    this.cache.clear();
    this.accessOrder.clear();
  }
}

function createLinkHotspotElement(hotspot, catalog, switchSceneRef) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('hotspot');
  wrapper.classList.add('link-hotspot');

  const icon = document.createElement('img');
  icon.src = 'img/link.png';
  icon.classList.add('link-hotspot-icon');

  const transformProperties = ['-ms-transform', '-webkit-transform', 'transform'];
  for (const property of transformProperties) {
    icon.style[property] = `rotate(${hotspot.rotation}rad)`;
  }

  wrapper.addEventListener('click', () => {
    switchSceneRef.current?.(hotspot.target);
  });

  stopTouchAndScrollEventPropagation(wrapper);

  const tooltip = document.createElement('div');
  tooltip.classList.add('hotspot-tooltip');
  tooltip.classList.add('link-hotspot-tooltip');
  const targetScene = catalog[hotspot.target];
  tooltip.innerHTML = targetScene?.name ?? hotspot.target;

  wrapper.appendChild(icon);
  wrapper.appendChild(tooltip);

  return wrapper;
}

function createInfoHotspotElement(hotspot, modals) {
  const wrapper = document.createElement('div');
  wrapper.classList.add('hotspot');
  wrapper.classList.add('info-hotspot');

  const header = document.createElement('div');
  header.classList.add('info-hotspot-header');

  const iconWrapper = document.createElement('div');
  iconWrapper.classList.add('info-hotspot-icon-wrapper');
  const icon = document.createElement('img');
  icon.src = 'img/info.png';
  icon.classList.add('info-hotspot-icon');
  iconWrapper.appendChild(icon);

  const titleWrapper = document.createElement('div');
  titleWrapper.classList.add('info-hotspot-title-wrapper');
  const title = document.createElement('div');
  title.classList.add('info-hotspot-title');
  title.innerHTML = hotspot.title;
  titleWrapper.appendChild(title);

  const closeWrapper = document.createElement('div');
  closeWrapper.classList.add('info-hotspot-close-wrapper');
  const closeIcon = document.createElement('img');
  closeIcon.src = 'img/close.png';
  closeIcon.classList.add('info-hotspot-close-icon');
  closeWrapper.appendChild(closeIcon);

  header.appendChild(iconWrapper);
  header.appendChild(titleWrapper);
  header.appendChild(closeWrapper);

  const text = document.createElement('div');
  text.classList.add('info-hotspot-text');
  text.innerHTML = hotspot.text;

  wrapper.appendChild(header);
  wrapper.appendChild(text);

  // The modal lives on <body> so it is not clipped by the panorama stage.
  // Track it so it is removed when the scene is destroyed.
  const modal = document.createElement('div');
  modal.innerHTML = wrapper.innerHTML;
  modal.classList.add('info-hotspot-modal');
  document.body.appendChild(modal);
  modals.push(modal);

  const toggle = () => {
    wrapper.classList.toggle('visible');
    modal.classList.toggle('visible');
  };

  wrapper.querySelector('.info-hotspot-header').addEventListener('click', toggle);
  modal.querySelector('.info-hotspot-close-wrapper').addEventListener('click', toggle);

  stopTouchAndScrollEventPropagation(wrapper);

  return wrapper;
}

function stopTouchAndScrollEventPropagation(element) {
  const eventList = [
    'touchstart',
    'touchmove',
    'touchend',
    'touchcancel',
    'wheel',
    'mousewheel',
  ];
  for (const eventName of eventList) {
    element.addEventListener(eventName, (event) => {
      event.stopPropagation();
    });
  }
}

function createGeometry(Marzipano, config) {
  const geometryConfig = config.geometry;
  const isLevelsArray = Array.isArray(geometryConfig);
  const levels = isLevelsArray ? geometryConfig : geometryConfig.levels;
  const type = isLevelsArray ? 'cube' : geometryConfig.type;

  if (type === 'equirectangular') {
    return new Marzipano.EquirectGeometry(levels);
  }
  return new Marzipano.CubeGeometry(levels);
}

function createView(Marzipano, config) {
  const limiter = Marzipano.RectilinearView.limit.traditional(
    config.faceSize,
    (100 * Math.PI) / 180,
    (120 * Math.PI) / 180,
  );
  return new Marzipano.RectilinearView(config.initialViewParameters, limiter);
}

function describeTile(tile) {
  if (!tile) {
    return 'unknown';
  }
  return `z${tile.z}/${tile.face}/${tile.y}/${tile.x}`;
}

/**
 * Texture and network events are emitted by the scene's texture store and
 * source, not by the viewer. Attach to those objects directly.
 */
function attachSceneDiagnostics(scene, sceneId, source) {
  const format = source.selectedFormat;
  const startTimes = new Map();

  if (source?.addEventListener) {
    source.addEventListener('networkError', (error, tile) => {
      const url = describeTile(tile);
      diagnostics.tile.requestError(sceneId, format, url, error?.message ?? 'Network error', 0);
    });
  }

  const layers = scene.listLayers ? scene.listLayers() : [];
  const store = layers[0]?.textureStore?.();
  if (!store) {
    return;
  }

  store.addEventListener('textureStartLoad', (tile) => {
    const url = describeTile(tile);
    startTimes.set(url, Date.now());
    diagnostics.tile.requestStart(sceneId, format, url);
  });

  store.addEventListener('textureLoad', (tile) => {
    const url = describeTile(tile);
    const startedAt = startTimes.get(url) ?? Date.now();
    startTimes.delete(url);
    diagnostics.tile.requestComplete(sceneId, format, url, Date.now() - startedAt, 0);
  });

  store.addEventListener('textureError', (tile, error) => {
    const url = describeTile(tile);
    startTimes.delete(url);
    diagnostics.tile.requestError(sceneId, format, url, error?.message ?? 'Texture error', 0);
  });
}

function destroySceneEntry(viewer, entry, reason) {
  if (!entry) {
    return;
  }
  for (const modal of entry.modals) {
    modal.remove();
  }
  viewer?.destroyScene?.(entry.scene);
  diagnostics.scene.destroyed(entry.data.id, reason);
}

function addHotspots(scene, config, catalog, switchSceneRef, modals) {
  const hotspotContainer = scene.hotspotContainer();

  for (const hotspot of config.linkHotspots) {
    const element = createLinkHotspotElement(hotspot, catalog, switchSceneRef);
    hotspotContainer.createHotspot(element, {
      yaw: hotspot.yaw,
      pitch: hotspot.pitch,
    });
  }

  for (const hotspot of config.infoHotspots) {
    const element = createInfoHotspotElement(hotspot, modals);
    hotspotContainer.createHotspot(element, {
      yaw: hotspot.yaw,
      pitch: hotspot.pitch,
    });
  }
}

/**
 * Custom hook for Marzipano viewer lifecycle management.
 * Creates a single viewer instance, manages the scene cache, and handles
 * scene switching without recreating the viewer.
 *
 * @param {Object} options
 * @param {React.RefObject<HTMLElement>} options.containerRef - Panorama container
 * @param {string} options.initialSceneId - Initial scene ID to load
 * @param {Object} options.catalog - Scene catalog
 * @param {boolean} [options.enabled=true] - Skip initialization when false
 * @param {Function} [options.onReady] - Callback when a scene is displayed
 * @param {Function} [options.onError] - Callback on load/switch failure
 * @returns {Object} { viewerStatus, currentSceneId, switchScene }
 */
export function usePanoramaViewer({
  containerRef,
  initialSceneId,
  catalog,
  enabled = true,
  onReady,
  onError,
}) {
  const viewerRef = useRef(null);
  const sceneCacheRef = useRef(new SceneCache(MAX_CACHED_SCENES));
  const currentSceneIdRef = useRef(initialSceneId);
  const initialSceneIdRef = useRef(initialSceneId);
  const lifecyclePhaseRef = useRef('initializing');
  const getOrCreateSceneRef = useRef(null);
  const switchSceneRef = useRef(null);
  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);

  const [viewerStatus, setViewerStatus] = useState('loading');
  const [currentSceneId, setCurrentSceneId] = useState(initialSceneId);

  useEffect(() => {
    initialSceneIdRef.current = initialSceneId;
    onReadyRef.current = onReady;
    onErrorRef.current = onError;
  }, [initialSceneId, onReady, onError]);

  const getOrCreateScene = useCallback(
    (sceneId, viewer) => {
      const Marzipano = getMarzipano();
      const cache = sceneCacheRef.current;
      const cachedEntry = cache.get(sceneId);
      if (cachedEntry) {
        diagnostics.scene.cached(sceneId);
        return cachedEntry;
      }

      const config = catalog[sceneId];
      if (!config) {
        throw new Error(`Scene not found in catalog: ${sceneId}`);
      }

      const source = createTileSource(config);
      const geometry = createGeometry(Marzipano, config);
      const view = createView(Marzipano, config);
      const scene = viewer.createScene({
        source,
        geometry,
        view,
        pinFirstLevel: config.pinFirstLevel ?? false,
      });

      attachSceneDiagnostics(scene, sceneId, source);

      const modals = [];
      addHotspots(scene, config, catalog, switchSceneRef, modals);

      const evictedEntry = cache.set(sceneId, {
        scene,
        view,
        data: config,
        modals,
      });
      destroySceneEntry(viewer, evictedEntry, 'lru');

      diagnostics.scene.created(sceneId, cache.size);
      return cache.get(sceneId);
    },
    [catalog],
  );

  const switchScene = useCallback(
    (sceneId) => {
      if (!sceneId || sceneId === currentSceneIdRef.current) {
        return;
      }

      const viewer = viewerRef.current;
      if (!viewer) {
        console.warn('Panorama viewer is not ready yet');
        return;
      }

      const fromSceneId = currentSceneIdRef.current;
      lifecyclePhaseRef.current = 'switching';

      try {
        const sceneEntry = getOrCreateScene(sceneId, viewer);
        viewer.switchScene(sceneEntry.scene);
        currentSceneIdRef.current = sceneId;
        setCurrentSceneId(sceneId);
        lifecyclePhaseRef.current = 'ready';
        diagnostics.scene.switched(fromSceneId, sceneId);
        onReadyRef.current?.(sceneId);
      } catch (error) {
        lifecyclePhaseRef.current = 'ready';
        diagnostics.scene.error(sceneId, error?.message ?? 'Scene switch failed');
        onErrorRef.current?.(error, sceneId);
      }
    },
    [getOrCreateScene],
  );

  useEffect(() => {
    getOrCreateSceneRef.current = getOrCreateScene;
  }, [getOrCreateScene]);

  useEffect(() => {
    switchSceneRef.current = switchScene;
  }, [switchScene]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    // Capture cache reference for cleanup to avoid stale ref warning
    const sceneCache = sceneCacheRef.current;

    const Marzipano = readMarzipanoGlobal();
    if (!Marzipano) {
      // Defer state update to avoid synchronous setState in effect body
      setTimeout(() => {
        setViewerStatus('error');
        onErrorRef.current?.(
          new Error('Marzipano global is not available'),
          initialSceneIdRef.current,
        );
      }, 0);
      return undefined;
    }

    const viewer = new Marzipano.Viewer(container, {
      controls: {
        mouseViewMode: 'drag',
      },
      stage: {
        antialias: true,
        preserveDrawingBuffer: false,
        generateMipmaps: true,
      },
    });

    viewerRef.current = viewer;
    lifecyclePhaseRef.current = 'ready';
    diagnostics.viewer.created();

    let lastViewChange = 0;
    const handleViewChange = () => {
      const now = Date.now();
      if (now - lastViewChange < VIEW_CHANGE_THROTTLE_MS) {
        return;
      }
      lastViewChange = now;

      const view = viewer.view();
      if (!view) {
        return;
      }
      diagnostics.view.change(
        currentSceneIdRef.current,
        view.yaw(),
        view.pitch(),
        view.fov(),
      );
    };
    viewer.addEventListener('viewChange', handleViewChange);

    const stage = viewer.stage();
    const handleRenderComplete = () => {
      diagnostics.render.complete(currentSceneIdRef.current);
    };
    stage?.addEventListener?.('renderComplete', handleRenderComplete);

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        viewer.updateSize();
        diagnostics.resize(currentSceneIdRef.current);
      });
      resizeObserver.observe(container);
    }

    try {
      const sceneId = initialSceneIdRef.current;
      const sceneEntry = getOrCreateSceneRef.current(sceneId, viewer);
      viewer.switchScene(sceneEntry.scene);
      currentSceneIdRef.current = sceneId;
      setCurrentSceneId(sceneId);
      setViewerStatus('ready');
      onReadyRef.current?.(sceneId);
    } catch (error) {
      setViewerStatus('error');
      onErrorRef.current?.(error, initialSceneIdRef.current);
    }

    return () => {
      viewer.removeEventListener('viewChange', handleViewChange);
      stage?.removeEventListener?.('renderComplete', handleRenderComplete);
      resizeObserver?.disconnect();

      sceneCache.forEach((entry) => {
        destroySceneEntry(viewer, entry, 'unmount');
      });
      sceneCache.clear();

      viewer.destroy();
      viewerRef.current = null;
      lifecyclePhaseRef.current = 'destroyed';
      diagnostics.viewer.destroyed();
    };
  }, [enabled, containerRef]);

  return {
    viewerStatus,
    currentSceneId,
    switchScene,
  };
}
