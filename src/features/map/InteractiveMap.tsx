import { useEffect, useMemo, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import { regions } from '@/data/regions';
import { useAppStore } from '@/store/useAppStore';
import { MapMarkerLayer } from './MapMarkerLayer';
import type { Region, Company } from '@/types';

interface InteractiveMapProps {
  regionId: Region;
  startups: Company[];
}

type RegionBounds = [[number, number], [number, number]];

function mergeBoundsWithStartups(
  bounds: RegionBounds | undefined,
  startups: Company[],
): RegionBounds | undefined {
  let minLng = bounds?.[0][0] ?? Infinity;
  let minLat = bounds?.[0][1] ?? Infinity;
  let maxLng = bounds?.[1][0] ?? -Infinity;
  let maxLat = bounds?.[1][1] ?? -Infinity;

  for (const startup of startups) {
    minLng = Math.min(minLng, startup.lng);
    minLat = Math.min(minLat, startup.lat);
    maxLng = Math.max(maxLng, startup.lng);
    maxLat = Math.max(maxLat, startup.lat);
  }

  if (!Number.isFinite(minLng) || !Number.isFinite(minLat) || !Number.isFinite(maxLng) || !Number.isFinite(maxLat)) {
    return undefined;
  }

  return [[minLng, minLat], [maxLng, maxLat]];
}

function padBounds(bounds: RegionBounds, pad: number): RegionBounds {
  return [
    [bounds[0][0] - pad, bounds[0][1] - pad],
    [bounds[1][0] + pad, bounds[1][1] + pad],
  ];
}

function formatCoord(lat: number, lng: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lngDir = lng >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(4)}° ${latDir}  ${Math.abs(lng).toFixed(4)}° ${lngDir}`;
}

export function InteractiveMap({ regionId, startups }: InteractiveMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const selectStartup = useAppStore((s) => s.selectStartup);

  const regionConfig = regions.find((r) => r.id === regionId);
  const center = regionConfig?.center ?? [-79.383, 43.648];
  const zoom = regionConfig?.zoom ?? 14;
  const bearing = regionConfig?.bearing ?? 0;
  const pitch = regionConfig?.pitch ?? 0;

  // Merge static region bounds with startup coordinates so markers remain reachable.
  const fitBounds = useMemo(
    () => mergeBoundsWithStartups(regionConfig?.bounds, startups),
    [regionConfig?.bounds, startups],
  );
  const maxBounds = useMemo(
    () => (fitBounds ? padBounds(fitBounds, 0.03) : undefined),
    [fitBounds],
  );

  // Initialize map
  useEffect(() => {
    if (!containerRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      style: 'https://tiles.openfreemap.org/styles/positron',
      center: center as [number, number],
      zoom,
      pitch,
      bearing,
      attributionControl: false,
      maxBounds: maxBounds as maplibregl.LngLatBoundsLike | undefined,
      minZoom: zoom - 0.5,
      maxZoom: 18,
    });

    // Fit to bounds on init if available, so the region fills the viewport
    if (fitBounds) {
      map.fitBounds(fitBounds as maplibregl.LngLatBoundsLike, {
        padding: 80,
        bearing,
        pitch,
        duration: 0,
      });
    }

    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      'bottom-right'
    );

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-left'
    );

    map.on('load', () => {
      // Ensure canvas matches container after layout settles
      requestAnimationFrame(() => map.resize());
      mapRef.current = map;
      setMapReady(true);
    });

    // Click-to-deselect: clicking empty map clears selection
    map.on('click', () => {
      selectStartup(null);
    });

    return () => {
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fly to region when regionId changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !regionConfig) return;

    // Update constraints for the new region
    const newMinZoom = (regionConfig.zoom ?? 14) - 0.5;
    map.setMinZoom(newMinZoom);

    const newBearing = regionConfig.bearing ?? 0;
    const newPitch = regionConfig.pitch ?? 0;

    let boundsTimer: ReturnType<typeof setTimeout> | null = null;

    if (fitBounds) {
      map.setMaxBounds(null);
      map.fitBounds(fitBounds as maplibregl.LngLatBoundsLike, {
        padding: 80,
        bearing: newBearing,
        pitch: newPitch,
        duration: 1200,
      });
      boundsTimer = setTimeout(() => {
        if (maxBounds) {
          map.setMaxBounds(maxBounds as maplibregl.LngLatBoundsLike);
        }
      }, 1300);
    } else {
      map.flyTo({
        center: regionConfig.center,
        zoom: regionConfig.zoom,
        bearing: newBearing,
        pitch: newPitch,
        duration: 1200,
      });
    }

    return () => {
      if (boundsTimer) clearTimeout(boundsTimer);
    };
  }, [fitBounds, maxBounds, regionId, regionConfig]);

  return (
    <div className="absolute inset-0 map-glow-border hud-corners">
      <div ref={containerRef} className="w-full h-full" />
      {/* Subtle vignette only — no grid overlay so map detail is fully visible */}
      <div className="map-vignette absolute inset-0 pointer-events-none" />
      {/* Corner brackets (top-right and bottom-left) */}
      <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-cyan-500/50 pointer-events-none z-5" />
      <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-cyan-500/50 pointer-events-none z-5" />
      {/* Coordinate readout */}
      <div className="absolute bottom-10 right-2 z-10 pointer-events-none">
        <span className="text-[9px] font-mono text-slate-500 coord-tick">
          {formatCoord(center[1], center[0])}
        </span>
      </div>
      {/* Marker layer */}
      {mapReady && mapRef.current && (
        <MapMarkerLayer map={mapRef.current} startups={startups} />
      )}
    </div>
  );
}


