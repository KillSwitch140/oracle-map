import { useLocation } from 'react-router-dom';
import { companies } from '@/data/companies';
import { regions } from '@/data/regions';
import { useAppStore } from '@/store/useAppStore';

export function StatusFooter() {
  const location = useLocation();
  const activeFilters = useAppStore((s) => s.activeFilters);
  const totalRoles = companies.reduce((acc, c) => acc + c.openRoles.length, 0);

  // Resolve region coordinates from URL
  const regionMatch = location.pathname.match(/^\/region\/(.+)$/);
  const currentRegion = regionMatch
    ? regions.find((r) => r.id === regionMatch[1])
    : null;

  return (
    <footer className="flex items-center justify-between h-7 px-4 bg-navy-900 border-t border-hud-border text-xs font-mono shrink-0 z-30">
      <div className="flex items-center gap-4">
        <span className="text-status-active flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-status-active inline-block hud-pulse" />
          ONLINE
        </span>
        <span className="text-slate-500">
          {activeFilters.length > 0
            ? `FILTERS: ${activeFilters.length} ACTIVE`
            : 'NO FILTERS'}
        </span>
      </div>
      <div className="flex items-center gap-4 text-slate-400">
        <span>ZONES: {regions.length}</span>
        <span>COMPANIES: {companies.length}</span>
        <span>OPEN ROLES: {totalRoles}</span>
        <span className="text-slate-500">v1.0</span>
      </div>
      <div className="text-slate-500">
        {location.pathname === '/' ? (
          'COORD: 43.6532° N, 79.3832° W'
        ) : currentRegion ? (
          <span className="coord-tick">
            COORD: {Math.abs(currentRegion.center[1]).toFixed(4)}° {currentRegion.center[1] >= 0 ? 'N' : 'S'},{' '}
            {Math.abs(currentRegion.center[0]).toFixed(4)}° {currentRegion.center[0] >= 0 ? 'E' : 'W'}
          </span>
        ) : (
          'SCANNING SECTOR...'
        )}
      </div>
    </footer>
  );
}
