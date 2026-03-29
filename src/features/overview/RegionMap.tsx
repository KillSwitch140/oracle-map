import { useNavigate } from 'react-router-dom';
import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { geoMercator, geoPath } from 'd3-geo';
import { regions } from '@/data/regions';
import { companyCountByRegion } from '@/data/companies';
import type { Region } from '@/types';
import type { GeoPermissibleObjects } from 'd3-geo';

/**
 * d3-geo uses spherical winding: exterior rings must be clockwise.
 * Most GIS tools export counter-clockwise (RFC 7946). If we don't
 * reverse, d3 interprets each polygon as "the entire globe minus
 * this area", producing a world-scale bounding box and a broken
 * projection. This helper reverses every polygon ring in-place.
 */
function fixWinding(fc: GeoJSON.FeatureCollection): GeoJSON.FeatureCollection {
  for (const feature of fc.features) {
    const geom = feature.geometry;
    if (geom.type === 'Polygon') {
      for (const ring of (geom as GeoJSON.Polygon).coordinates) {
        ring.reverse();
      }
    } else if (geom.type === 'MultiPolygon') {
      for (const polygon of (geom as GeoJSON.MultiPolygon).coordinates) {
        for (const ring of polygon) {
          ring.reverse();
        }
      }
    }
  }
  return fc;
}

// Map GeoJSON properties.id → app Region ID
const GEO_ID_TO_REGION: Record<string, Region> = {
  downtown:        'downtown',
  toronto_islands: 'toronto-islands',
  midtown:         'midtown',
  east_end:        'east-end',
  west_end:        'west-end',
};

// Label offsets — nudges to prevent overlap between adjacent zones.
const LABEL_OFFSETS: Partial<Record<Region, [number, number]>> = {
  'downtown':        [0, -10],
  'toronto-islands': [0, 24],
  'west-end':        [-8, 0],
  'east-end':        [8, 0],
};


interface GeoData {
  neighbourhoods: GeoJSON.FeatureCollection;
  majorRoads: GeoJSON.FeatureCollection;
  productZones: GeoJSON.FeatureCollection;
}

interface ZoneInfo {
  regionId: Region;
  label: string;
  d: string;
  cx: number;
  cy: number;
  bounds: { x: number; y: number; w: number; h: number };
}

const SVG_WIDTH = 780;
const SVG_HEIGHT = 520;
const PADDING = 8;

// Rotation angle (degrees) so the upper border of West End / Downtown / East End
// is perfectly horizontal. Computed from GeoJSON vertices of these zones.
const MAP_ROTATION = -16.3;

const MIN_ZOOM = 1.05;
const MAX_ZOOM = 6;
const WHEEL_STEP = 0.12;
const BTN_STEP = 0.4;

// Visual offset to push toronto-islands further from mainland (SVG units)
const ISLAND_OFFSET_Y = -15;
const ISLAND_SCALE = 0.75;  // Shrink island zone to 75% of projected size

// Initial pan offset — tune to shift the default map position up/down
const INITIAL_PAN_Y = 30;  // Positive = move map up

// Harbour cutout waypoints [lng, lat] — tune these to adjust the water line.
// Traced from the visible lower edges of West End / Downtown / East End zones.
const HARBOUR_W1: [number, number] = [-79.4235, 43.6298];  // West End bottom-left
const HARBOUR_W1B: [number, number] = [-79.4140, 43.6303]; // West End lower-mid
const HARBOUR_W2: [number, number] = [-79.3996, 43.6364];  // WE/DT junction
const HARBOUR_W2B: [number, number] = [-79.3796, 43.6380]; // Downtown lower-mid
const HARBOUR_W3: [number, number] = [-79.3683, 43.6423];  // DT/EE junction
const HARBOUR_W4: [number, number] = [-79.3280, 43.6589];  // East End bottom-right

/** Clamp translation so the content always covers the viewport (no empty space). */
function clampTx(tx: number, zoom: number): number {
  // At zoom=1 content exactly fills viewport → tx must be 0
  // At zoom>1 content is larger → allow panning within bounds
  const minTx = SVG_WIDTH * (1 - zoom);   // right edge of content stays right of viewport
  const maxTx = 0;                          // left edge of content stays left of viewport
  return Math.min(maxTx, Math.max(minTx, tx));
}

function clampTy(ty: number, zoom: number): number {
  const minTy = SVG_HEIGHT * (1 - zoom);
  const maxTy = 0;
  return Math.min(maxTy, Math.max(minTy, ty));
}

let geoDataCache: GeoData | null = null;
let geoDataPromise: Promise<GeoData> | null = null;

async function fetchGeoJson(url: string): Promise<GeoJSON.FeatureCollection> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
  }
  return response.json() as Promise<GeoJSON.FeatureCollection>;
}

async function loadGeoData(): Promise<GeoData> {
  if (geoDataCache) return geoDataCache;
  if (geoDataPromise) return geoDataPromise;

  geoDataPromise = Promise.all([
    fetchGeoJson('/geo/toronto-neighbourhoods-simplified.geojson'),
    fetchGeoJson('/geo/toronto-major-roads.geojson'),
    fetchGeoJson('/geo/toronto_product_zones.geojson'),
  ]).then(([neighbourhoods, majorRoads, productZones]) => {
    fixWinding(neighbourhoods);
    fixWinding(majorRoads); // has 13 building polygons
    fixWinding(productZones);

    const data: GeoData = { neighbourhoods, majorRoads, productZones };
    geoDataCache = data;
    return data;
  }).finally(() => {
    geoDataPromise = null;
  });

  return geoDataPromise;
}

export function RegionMap() {
  const navigate = useNavigate();
  const [hoveredRegion, setHoveredRegion] = useState<Region | null>(null);
  const [geoData, setGeoData] = useState<GeoData | null>(null);

  // --- Zoom & pan via CSS transform on <g> ---
  // State: zoom level + translation in SVG content coords.
  // Transform applied: translate(tx, ty) scale(zoom)
  // A content point P appears at screen position: P * zoom + (tx, ty)
  const svgRef = useRef<SVGSVGElement>(null);
  const gRef = useRef<SVGGElement>(null);
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [tx, setTx] = useState(clampTx(SVG_WIDTH / 2 - (SVG_WIDTH / 2) * MIN_ZOOM, MIN_ZOOM));
  const [ty, setTy] = useState(clampTy(SVG_HEIGHT / 2 - (SVG_HEIGHT / 2) * MIN_ZOOM + INITIAL_PAN_Y, MIN_ZOOM));
  const [isPanning, setIsPanning] = useState(false);
  const [smooth, setSmooth] = useState(false);
  const dragStartScreen = useRef<[number, number]>([0, 0]);
  const dragStartTx = useRef(0);
  const dragStartTy = useRef(0);
  const dragDistance = useRef(0);

  // Bypass React re-renders during rapid wheel/drag — write directly to DOM
  const zoomRef = useRef(zoom);
  const txRef = useRef(tx);
  const tyRef = useRef(ty);
  const rafId = useRef(0);

  const applyTransform = useCallback(() => {
    const g = gRef.current;
    if (g) g.setAttribute('transform', `translate(${txRef.current},${tyRef.current}) scale(${zoomRef.current})`);
  }, []);

  // Sync refs → React state (for UI like zoom indicator / reset button)
  const syncState = useCallback(() => {
    setZoom(zoomRef.current);
    setTx(txRef.current);
    setTy(tyRef.current);
  }, []);

  // Wheel zoom — zoom toward cursor, immediate DOM update
  const handleWheel = useCallback((e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;

    setSmooth(false);
    const direction = e.deltaY < 0 ? 1 : -1;
    const newZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoomRef.current * (1 + direction * WHEEL_STEP)));
    if (newZoom === zoomRef.current) return;

    const rect = svg.getBoundingClientRect();
    // Cursor in viewBox coords (viewBox is fixed 0 0 780 520)
    const mx = (e.clientX - rect.left) / rect.width * SVG_WIDTH;
    const my = (e.clientY - rect.top) / rect.height * SVG_HEIGHT;

    // Content point under cursor: P = (mx - tx) / zoom
    // After zoom change, keep P at same screen position:
    // mx = P * newZoom + newTx  →  newTx = mx - P * newZoom
    const px = (mx - txRef.current) / zoomRef.current;
    const py = (my - tyRef.current) / zoomRef.current;
    txRef.current = clampTx(mx - px * newZoom, newZoom);
    tyRef.current = clampTy(my - py * newZoom, newZoom);
    zoomRef.current = newZoom;

    cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(() => {
      applyTransform();
      syncState();
    });
  }, [applyTransform, syncState]);

  // Pan via mouse drag — immediate DOM update
  const handleMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return;
    setIsPanning(true);
    setSmooth(false);
    dragDistance.current = 0;
    dragStartScreen.current = [e.clientX, e.clientY];
    dragStartTx.current = txRef.current;
    dragStartTy.current = tyRef.current;
  }, []);

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!isPanning) return;
    const svg = svgRef.current;
    if (!svg) return;

    const rect = svg.getBoundingClientRect();
    const screenDx = e.clientX - dragStartScreen.current[0];
    const screenDy = e.clientY - dragStartScreen.current[1];
    dragDistance.current = Math.sqrt(screenDx * screenDx + screenDy * screenDy);

    // Convert screen pixel delta → viewBox delta, clamped to bounds
    txRef.current = clampTx(dragStartTx.current + (screenDx / rect.width) * SVG_WIDTH, zoomRef.current);
    tyRef.current = clampTy(dragStartTy.current + (screenDy / rect.height) * SVG_HEIGHT, zoomRef.current);

    cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(applyTransform);
  }, [isPanning, applyTransform]);

  const handleMouseUp = useCallback(() => {
    setIsPanning(false);
    syncState();
  }, [syncState]);

  const resetView = useCallback(() => {
    setSmooth(true);
    zoomRef.current = MIN_ZOOM;
    txRef.current = clampTx(SVG_WIDTH / 2 - (SVG_WIDTH / 2) * MIN_ZOOM, MIN_ZOOM);
    tyRef.current = clampTy(SVG_HEIGHT / 2 - (SVG_HEIGHT / 2) * MIN_ZOOM + INITIAL_PAN_Y, MIN_ZOOM);
    applyTransform();
    syncState();
  }, [applyTransform, syncState]);

  // Button zoom — smooth CSS transition toward center of view
  const buttonZoom = useCallback((direction: 1 | -1) => {
    setSmooth(true);
    const nz = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoomRef.current + direction * BTN_STEP));
    // Center of viewport in viewBox coords
    const cx = SVG_WIDTH / 2;
    const cy = SVG_HEIGHT / 2;
    // Content point at center: P = (cx - tx) / zoom
    const px = (cx - txRef.current) / zoomRef.current;
    const py = (cy - tyRef.current) / zoomRef.current;
    txRef.current = clampTx(cx - px * nz, nz);
    tyRef.current = clampTy(cy - py * nz, nz);
    zoomRef.current = nz;
    applyTransform();
    syncState();
  }, [applyTransform, syncState]);

  // Fetch GeoJSON once and reuse cache across overview remounts.
  useEffect(() => {
    let cancelled = false;
    loadGeoData()
      .then((data) => {
        if (!cancelled) setGeoData(data);
      })
      .catch((err) => {
        console.error('Failed to load GeoJSON data:', err);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Build projection and path generators, compute all SVG paths
  const layers = useMemo(() => {
    if (!geoData) return null;

    // Fit projection to product-zone extent — the zones define the overview framing.
    // The full neighbourhood/road base geography remains as a background layer
    // but is clipped to a padded rect around the zone bounds.
    const projection = geoMercator()
      .angle(MAP_ROTATION)
      .fitExtent(
        [[PADDING, PADDING], [SVG_WIDTH - PADDING, SVG_HEIGHT - PADDING]],
        geoData.productZones
      );
    const pathGen = geoPath(projection);

    // Compute projected bounding box of all product zones for the clip rect
    let clipMinX = Infinity, clipMinY = Infinity;
    let clipMaxX = -Infinity, clipMaxY = -Infinity;
    for (const feature of geoData.productZones.features) {
      const bounds = pathGen.bounds(feature as GeoPermissibleObjects);
      clipMinX = Math.min(clipMinX, bounds[0][0]);
      clipMinY = Math.min(clipMinY, bounds[0][1]);
      clipMaxX = Math.max(clipMaxX, bounds[1][0]);
      clipMaxY = Math.max(clipMaxY, bounds[1][1]);
    }
    // Tight padding — just enough for strokes/glow to not clip harshly
    const clipPad = 8;
    const clip = {
      x: clipMinX - clipPad,
      y: clipMinY - clipPad,
      w: clipMaxX - clipMinX + clipPad * 2,
      h: clipMaxY - clipMinY + clipPad * 2,
    };

    // Layer 1: Neighbourhood outlines — single concatenated path
    const neighbourhoodPath = geoData.neighbourhoods.features
      .map((f) => pathGen(f as GeoPermissibleObjects))
      .filter(Boolean)
      .join(' ');

    // Layer 2: Secondary roads — filter to motorway + primary only

    // Layer 3: Major roads — filter to LineString only (skip building polygons)
    const majorRoadPath = geoData.majorRoads.features
      .filter((f) => f.geometry.type === 'LineString')
      .map((f) => pathGen(f as GeoPermissibleObjects))
      .filter(Boolean)
      .join(' ');

    // Product zones — individual paths with property-based IDs
    const zones: ZoneInfo[] = [];
    for (const feature of geoData.productZones.features) {
      const geoId = feature.properties?.id as string;
      const regionId = GEO_ID_TO_REGION[geoId];
      if (!regionId) continue;

      const d = pathGen(feature as GeoPermissibleObjects) || '';
      const centroid = pathGen.centroid(feature as GeoPermissibleObjects);
      const bounds = pathGen.bounds(feature as GeoPermissibleObjects);

      const offset = LABEL_OFFSETS[regionId] ?? [0, 0];
      zones.push({
        regionId,
        label: (feature.properties?.label as string) ?? geoId.toUpperCase(),
        d,
        cx: centroid[0] + offset[0],
        cy: centroid[1] + offset[1],
        bounds: { x: bounds[0][0], y: bounds[0][1], w: bounds[1][0] - bounds[0][0], h: bounds[1][1] - bounds[0][1] },
      });
    }

    // Harbour cutout — project waypoints to SVG, build a smooth path whose
    // top edge follows the visible lower zone boundary, then closes off-canvas.
    const hw1 = projection(HARBOUR_W1);
    const hw1b = projection(HARBOUR_W1B);
    const hw2 = projection(HARBOUR_W2);
    const hw2b = projection(HARBOUR_W2B);
    const hw3 = projection(HARBOUR_W3);
    const hw4 = projection(HARBOUR_W4);

    const offBottom = SVG_HEIGHT + 100;
    let harbourCutoutPath: string | null = null;
    if (hw1 && hw1b && hw2 && hw2b && hw3 && hw4) {
      const farLeft = hw1[0] - 60;
      const farRight = hw4[0] + 60;
      const c34x = (hw3[0] + hw4[0]) / 2;
      const c34y = (hw3[1] + hw4[1]) / 2;

      harbourCutoutPath = [
        `M ${farLeft},${hw1[1]}`,
        `L ${hw1[0]},${hw1[1]}`,
        `L ${hw1b[0]},${hw1b[1]}`,
        `L ${hw2[0]},${hw2[1]}`,
        `L ${hw2b[0]},${hw2b[1]}`,
        `L ${hw3[0]},${hw3[1]}`,
        `Q ${c34x},${c34y} ${hw4[0]},${hw4[1]}`,
        `L ${farRight},${hw4[1]}`,
        `L ${farRight},${offBottom}`,
        `L ${farLeft},${offBottom}`,
        `Z`,
      ].join(' ');
    }

    const islandZone = zones.find((z) => z.regionId === 'toronto-islands');
    const islandBounds = islandZone?.bounds;
    const islandBorderPath = islandZone?.d ?? '';
    const islandCenter = islandBounds
      ? { x: islandBounds.x + islandBounds.w / 2, y: islandBounds.y + islandBounds.h / 2 }
      : null;

    // Build deduped mainland border mesh — each edge segment rendered exactly once
    // so shared zone edges (e.g. Downtown/East End) aren't brighter than outer edges.
    const edgeMap = new Map<string, [number, number, number, number]>();
    for (const feature of geoData.productZones.features) {
      const geoId = feature.properties?.id as string;
      const rid = GEO_ID_TO_REGION[geoId];
      if (!rid || rid === 'toronto-islands') continue;

      const geom = feature.geometry;
      const rings: number[][][] = [];
      if (geom.type === 'Polygon') {
        rings.push(...(geom as GeoJSON.Polygon).coordinates);
      } else if (geom.type === 'MultiPolygon') {
        for (const poly of (geom as GeoJSON.MultiPolygon).coordinates) {
          rings.push(...poly);
        }
      }

      for (const ring of rings) {
        for (let i = 0; i < ring.length - 1; i++) {
          const p1 = projection(ring[i] as [number, number]);
          const p2 = projection(ring[i + 1] as [number, number]);
          if (!p1 || !p2) continue;

          // Normalize endpoints so A→B and B→A produce the same key
          const [a, b] = (p1[0] < p2[0] || (p1[0] === p2[0] && p1[1] < p2[1]))
            ? [p1, p2] : [p2, p1];
          const key = `${a[0].toFixed(1)},${a[1].toFixed(1)}-${b[0].toFixed(1)},${b[1].toFixed(1)}`;

          if (!edgeMap.has(key)) {
            edgeMap.set(key, [a[0], a[1], b[0], b[1]]);
          }
        }
      }
    }

    const mainlandBorderPath = Array.from(edgeMap.values())
      .map(([x1, y1, x2, y2]) => `M${x1},${y1}L${x2},${y2}`)
      .join(' ');

    return { neighbourhoodPath, majorRoadPath, zones, clip, harbourCutoutPath, islandBounds, islandCenter, islandBorderPath, mainlandBorderPath };
  }, [geoData]);

  if (!layers) {
    return (
      <div className="flex items-center justify-center w-full h-full">
        <span className="font-mono text-[11px] text-hud-cyan/30 animate-pulse tracking-widest">
          LOADING SECTOR DATA...
        </span>
      </div>
    );
  }

  const renderZone = (zone: ZoneInfo) => {
    const isHovered = hoveredRegion === zone.regionId;
    const regionData = regions.find((r) => r.id === zone.regionId);
    const isIslands = zone.regionId === 'toronto-islands';
    const isDowntown = zone.regionId === 'downtown';
    return (
      <g
        key={zone.regionId}
        onClick={() => { if (dragDistance.current < 5) navigate(`/region/${zone.regionId}`); }}
        onMouseEnter={() => setHoveredRegion(zone.regionId)}
        onMouseLeave={() => setHoveredRegion(null)}
        className="cursor-pointer"
      >
        {/* Island fill — rendered separately with soft mask so edges blend into water */}
        {isIslands && !isHovered && (
          <path
            d={zone.d}
            fill="rgba(12,20,38,0.85)"
            stroke="none"
            mask="url(#island-fill-mask)"
          />
        )}

        {/* Zone shape — fill only at idle (border mesh handles idle borders), stroke on hover */}
        <path
          d={zone.d}
          fill={isHovered ? 'rgba(0,229,255,0.06)' : 'rgba(0,229,255,0)'}
          stroke={isHovered ? 'rgba(0,229,255,0.7)' : 'none'}
          strokeWidth={isHovered ? 1.5 : 0}
          vectorEffect="non-scaling-stroke"
          className="transition-all duration-200"
        />

        {/* Outer glow on hover */}
        {isHovered && (
          <path
            d={zone.d}
            fill="none"
            stroke="rgba(0,229,255,0.20)"
            strokeWidth="2.5"
            vectorEffect="non-scaling-stroke"
            filter="url(#glow)"
          />
        )}

        {/* Pulse dot at centroid — counter-scale so it stays constant screen size */}
        <circle
          cx={zone.cx}
          cy={zone.cy}
          r={(isIslands ? 1.5 / ISLAND_SCALE : 2) / zoom}
          fill={isDowntown ? 'rgba(0,229,255,0.40)' : 'rgba(0,229,255,0.30)'}
          className="region-pulse"
        />

        {/* Labels group — counter-scale around centroid so text stays
            constant screen size while zone polygons grow on zoom-in */}
        <g transform={`translate(${zone.cx},${zone.cy}) scale(${1 / (zoom * (isIslands ? ISLAND_SCALE : 1))}) translate(${-zone.cx},${-zone.cy})`}>
          {/* Zone label */}
          <text
            x={zone.cx}
            y={zone.cy - 8}
            textAnchor="middle"
            className="font-mono text-[10px] tracking-wider pointer-events-none"
            fill={isHovered ? '#00e5ff' : isDowntown ? 'rgba(220,230,240,0.95)' : 'rgba(200,210,225,0.78)'}
            style={{ textShadow: '0 0 6px rgba(6,10,18,0.9), 0 0 12px rgba(6,10,18,0.7)' }}
          >
            {zone.label.toUpperCase()}
          </text>

          {/* Company count */}
          {regionData && (
            <text
              x={zone.cx}
              y={zone.cy + 6}
              textAnchor="middle"
              className="font-mono text-[8px] pointer-events-none"
              fill={isHovered ? 'rgba(0,229,255,0.8)' : isDowntown ? 'rgba(0,229,255,0.40)' : 'rgba(0,229,255,0.28)'}
              style={{ textShadow: '0 0 6px rgba(6,10,18,0.9)' }}
            >
              {companyCountByRegion(regionData.id)} COMPANIES
            </text>
          )}

          {/* Special badge for Islands */}
          {isIslands && !isHovered && (
            <text
              x={zone.cx}
              y={zone.cy + 18}
              textAnchor="middle"
              className="font-mono text-[7px] tracking-wider pointer-events-none"
              fill="rgba(0,229,255,0.28)"
            >
              REMOTE / HYBRID
            </text>
          )}

          {/* Hover prompt */}
          {isHovered && (
            <text
              x={zone.cx}
              y={zone.cy + 20}
              textAnchor="middle"
              className="font-mono text-[8px] tracking-wider pointer-events-none"
              fill="rgba(0,229,255,0.5)"
            >
              CLICK TO EXPLORE →
            </text>
          )}
        </g>
      </g>
    );
  };

  return (
    <div className="relative w-full h-full">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
        className="w-full h-full max-w-full max-h-full"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: isPanning ? 'grabbing' : 'grab', overflow: 'hidden' }}
      >
      <defs>
        <filter id="glow">
          <feGaussianBlur stdDeviation="4" result="coloredBlur" />
          <feMerge>
            <feMergeNode in="coloredBlur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        <linearGradient id="scanGradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(0,229,255,0)" />
          <stop offset="30%" stopColor="rgba(0,229,255,0.25)" />
          <stop offset="50%" stopColor="rgba(0,229,255,0.5)" />
          <stop offset="70%" stopColor="rgba(0,229,255,0.25)" />
          <stop offset="100%" stopColor="rgba(0,229,255,0)" />
        </linearGradient>

        {/* Clip scan sweep to land geometry */}
        <clipPath id="land-clip" clipPathUnits="userSpaceOnUse">
          <path d={layers.neighbourhoodPath} />
        </clipPath>

        {/* Soft mask for island fill — blurred rounded rect so fill blends into water */}
        <filter id="islandBlur"><feGaussianBlur stdDeviation="8" /></filter>
        {layers.islandBounds && (() => {
          const b = layers.islandBounds;
          const inset = 6;
          return (
            <mask id="island-fill-mask" maskUnits="userSpaceOnUse" x={b.x - 20} y={b.y - 20} width={b.w + 40} height={b.h + 40}>
              <rect x={b.x - 20} y={b.y - 20} width={b.w + 40} height={b.h + 40} fill="black" />
              <rect x={b.x + inset} y={b.y + inset} width={b.w - inset * 2} height={b.h - inset * 2} fill="white" rx={12} ry={12} filter="url(#islandBlur)" />
            </mask>
          );
        })()}
      </defs>

      {/* Transform group — CSS transition for button zoom, instant for wheel/drag */}
      <g
        ref={gRef}
        transform={`translate(${tx},${ty}) scale(${zoom})`}
        style={{ transition: smooth ? 'transform 0.25s ease-out' : 'none' }}
      >

      {/* Base geography — neighbourhood polygons define the land mass.
          Their fill against page bg (#060a12) forms the coastline. */}
      <g>
        {/* === LAYER 1: Land mass fill + neighbourhood outlines === */}
        <path
          d={layers.neighbourhoodPath}
          fill="rgba(18,26,48,1)"
          stroke="rgba(0,229,255,0.13)"
          strokeWidth="0.5"
          vectorEffect="non-scaling-stroke"
        />

        {/* === LAYER 2: Major roads (primary network) === */}
        <path
          d={layers.majorRoadPath}
          fill="none"
          stroke="rgba(0,229,255,0.28)"
          strokeWidth="0.9"
          vectorEffect="non-scaling-stroke"
        />

        {/* === LAYER 5: Scan sweep — clipped to land so it doesn't sweep over water === */}
        <g opacity="0.08" clipPath="url(#land-clip)">
          <rect x="0" y="0" width={SVG_WIDTH} height="2" fill="url(#scanGradient)">
            <animateTransform
              attributeName="transform"
              type="translate"
              values={`0,0;0,${layers.clip.y + layers.clip.h};0,0`}
              dur="8s"
              repeatCount="indefinite"
            />
          </rect>
        </g>
      </g>

      {/* === Harbour water cutout — paints over harbour area with page bg === */}
      {layers.harbourCutoutPath && (
        <path d={layers.harbourCutoutPath} fill="#060a12" />
      )}

      {/* === LAYER 4: Mainland zone border mesh — deduped so shared edges aren't brighter === */}
      {/* Glow underlay */}
      <path
        d={layers.mainlandBorderPath}
        fill="none"
        stroke="rgba(0,229,255,0.07)"
        strokeWidth="3"
        vectorEffect="non-scaling-stroke"
        filter="url(#glow)"
      />
      {/* Crisp line */}
      <path
        d={layers.mainlandBorderPath}
        fill="none"
        stroke="rgba(0,229,255,0.35)"
        strokeWidth="1.0"
        vectorEffect="non-scaling-stroke"
      />

      {/* === LAYER 6a: Mainland zone interaction overlays (no idle stroke — mesh handles it) === */}
      <g>
        {layers.zones
          .filter((z) => z.regionId !== 'toronto-islands')
          .map(renderZone)}
      </g>

      {/* === LAYER 6b: Toronto Islands — same border treatment, offset + scale for separation === */}
      <g transform={
        layers.islandCenter
          ? `translate(0,${ISLAND_OFFSET_Y}) translate(${layers.islandCenter.x},${layers.islandCenter.y}) scale(${ISLAND_SCALE}) translate(${-layers.islandCenter.x},${-layers.islandCenter.y})`
          : `translate(0,${ISLAND_OFFSET_Y})`
      }>
        {/* Island border — same two-layer glow+crisp as mainland mesh */}
        <path
          d={layers.islandBorderPath}
          fill="none"
          stroke="rgba(0,229,255,0.07)"
          strokeWidth="3"
          vectorEffect="non-scaling-stroke"
          filter="url(#glow)"
        />
        <path
          d={layers.islandBorderPath}
          fill="none"
          stroke="rgba(0,229,255,0.35)"
          strokeWidth="1.0"
          vectorEffect="non-scaling-stroke"
        />
        {layers.zones
          .filter((z) => z.regionId === 'toronto-islands')
          .map(renderZone)}
      </g>

      </g>
    </svg>

      {/* Zoom controls */}
      <div className="absolute bottom-3 left-3 flex flex-col gap-1">
        <button
          onClick={() => buttonZoom(1)}
          className="w-7 h-7 flex items-center justify-center font-mono text-sm
                     border border-hud-cyan/20 bg-navy-900/80 text-hud-cyan/60
                     hover:bg-hud-cyan/10 hover:text-hud-cyan transition-colors"
          title="Zoom in"
        >
          +
        </button>
        <button
          onClick={() => buttonZoom(-1)}
          className="w-7 h-7 flex items-center justify-center font-mono text-sm
                     border border-hud-cyan/20 bg-navy-900/80 text-hud-cyan/60
                     hover:bg-hud-cyan/10 hover:text-hud-cyan transition-colors"
          title="Zoom out"
        >
          −
        </button>
        {zoom > MIN_ZOOM + 0.05 && (
          <button
            onClick={resetView}
            className="w-7 h-7 flex items-center justify-center font-mono text-[9px]
                       border border-hud-cyan/20 bg-navy-900/80 text-hud-cyan/60
                       hover:bg-hud-cyan/10 hover:text-hud-cyan transition-colors"
            title="Reset view"
          >
            ⟲
          </button>
        )}
      </div>

      {/* Zoom level indicator */}
      {zoom > MIN_ZOOM + 0.05 && (
        <div className="absolute top-2 left-3 font-mono text-[9px] text-hud-cyan/30 tracking-wider">
          {zoom.toFixed(1)}×
        </div>
      )}
    </div>
  );
}


