import { useEffect, useRef } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import maplibregl from 'maplibre-gl';
import { useAppStore } from '@/store/useAppStore';
import { MapPopup } from './MapPopup';
import type { Company } from '@/types';
import { INDUSTRY_COLORS } from '@/constants/industryColors';

const SVG_NS = 'http://www.w3.org/2000/svg';

function createMarkerElement(company: Company, isSelected: boolean): HTMLDivElement {
  const color = INDUSTRY_COLORS[company.industry] ?? '#00e5ff';
  const size = isSelected ? 28 : 20;
  const letter = company.industry.charAt(0);

  const el = document.createElement('div');
  el.style.width = `${size}px`;
  el.style.height = `${size}px`;
  el.style.cursor = 'pointer';
  el.style.position = 'relative';
  el.style.setProperty('--marker-color', color);

  if (isSelected) {
    el.classList.add('marker-selected-pulse');
    el.style.zIndex = '10';
  } else {
    el.classList.add('marker-hover-glow');
  }

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.style.filter = `drop-shadow(0 0 ${isSelected ? '8' : '3'}px ${color}${isSelected ? '' : '80'})`;

  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', 'M12 2 L22 12 L12 22 L2 12 Z');
  path.setAttribute('fill', isSelected ? color : `${color}40`);
  path.setAttribute('stroke', color);
  path.setAttribute('stroke-width', isSelected ? '2' : '1.5');
  svg.appendChild(path);

  if (isSelected) {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', '12');
    circle.setAttribute('cy', '12');
    circle.setAttribute('r', '3');
    circle.setAttribute('fill', 'white');
    circle.setAttribute('opacity', '0.9');
    svg.appendChild(circle);
  } else {
    // Industry letter for non-selected markers
    const text = document.createElementNS(SVG_NS, 'text');
    text.setAttribute('x', '12');
    text.setAttribute('y', '13.5');
    text.setAttribute('text-anchor', 'middle');
    text.setAttribute('dominant-baseline', 'middle');
    text.setAttribute('fill', color);
    text.setAttribute('font-size', '8');
    text.setAttribute('font-family', 'monospace');
    text.setAttribute('font-weight', 'bold');
    text.textContent = letter;
    svg.appendChild(text);
  }

  el.appendChild(svg);
  return el;
}

interface MapMarkerLayerProps {
  map: maplibregl.Map;
  startups: Company[];
}

export function MapMarkerLayer({ map, startups }: MapMarkerLayerProps) {
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const popupRef = useRef<maplibregl.Popup | null>(null);
  const popupRootRef = useRef<Root | null>(null);
  const selectedStartup = useAppStore((s) => s.selectedStartup);
  const selectStartup = useAppStore((s) => s.selectStartup);

  useEffect(() => {
    const currentMarkers = markersRef.current;
    const clearPopup = () => {
      if (popupRef.current) {
        popupRef.current.remove();
        popupRef.current = null;
      }
      if (popupRootRef.current) {
        popupRootRef.current.unmount();
        popupRootRef.current = null;
      }
    };

    // Remove all existing markers and re-create (ensures selected state is current)
    for (const marker of currentMarkers.values()) {
      marker.remove();
    }
    currentMarkers.clear();

    // Create markers for current startups
    for (const company of startups) {
      const isSelected = selectedStartup?.id === company.id;
      const el = createMarkerElement(company, isSelected);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        selectStartup(company);
      });

      el.addEventListener('mouseenter', () => {
        // Skip popup for already-selected marker (detail panel is open)
        if (selectedStartup?.id === company.id) return;

        clearPopup();

        const popupContainer = document.createElement('div');
        const root = createRoot(popupContainer);
        popupRootRef.current = root;
        root.render(
          <MapPopup
            company={company}
            onViewDetails={() => selectStartup(company)}
          />
        );

        const popup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 15,
          className: 'map-popup-hud',
          maxWidth: 'none',
        })
          .setLngLat([company.lng, company.lat])
          .setDOMContent(popupContainer)
          .addTo(map);

        popupRef.current = popup;
      });

      el.addEventListener('mouseleave', () => {
        clearPopup();
      });

      const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
        .setLngLat([company.lng, company.lat])
        .addTo(map);
      currentMarkers.set(company.id, marker);
    }

    return () => {
      for (const marker of currentMarkers.values()) {
        marker.remove();
      }
      currentMarkers.clear();
      clearPopup();
    };
  }, [map, startups, selectedStartup, selectStartup]);

  return null;
}
