import { useParams, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { regions } from '@/data/regions';
import { InteractiveMap } from '@/features/map/InteractiveMap';
import { useFilteredCompanies } from '@/features/map/useFilteredCompanies';
import { RegionStats } from './RegionStats';
import type { Region } from '@/types';

export function RegionScreen() {
  const { regionId } = useParams<{ regionId: string }>();
  const navigate = useNavigate();
  const selectStartup = useAppStore((s) => s.selectStartup);
  const selectedStartup = useAppStore((s) => s.selectedStartup);

  const region = regions.find((r) => r.id === regionId);
  const regionCompanies = useFilteredCompanies(regionId as Region);

  // Clear selection when it's no longer in the filtered list
  useEffect(() => {
    if (selectedStartup && !regionCompanies.some((c) => c.id === selectedStartup.id)) {
      selectStartup(null);
    }
  }, [regionCompanies, selectedStartup, selectStartup]);

  // Clear selection when leaving the region screen
  useEffect(() => {
    return () => selectStartup(null);
  }, [selectStartup]);

  if (!region) {
    return (
      <div className="flex items-center justify-center h-full font-mono text-slate-500">
        <p>SECTOR NOT FOUND. <button onClick={() => navigate('/')} className="text-hud-cyan underline">RETURN TO COMMAND</button></p>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Region header */}
      <div className="absolute top-4 left-4 z-10">
        <button
          onClick={() => navigate('/')}
          className="text-[10px] font-mono text-slate-400 hover:text-hud-cyan transition-colors mb-1 flex items-center gap-1"
        >
          ← BACK TO OVERVIEW
        </button>
        <h1 className="font-mono text-sm font-bold tracking-widest text-slate-200">
          ◈ REGION: <span className="text-hud-cyan text-glow">{region.label.toUpperCase()}</span>
        </h1>
        <p className="text-[10px] font-mono text-slate-400 mt-0.5">
          {region.description}
        </p>
      </div>

      <InteractiveMap regionId={regionId as Region} startups={regionCompanies} />

      {/* Sector chip overlay */}
      <div className="absolute top-4 right-4 z-10 region-label-chip bg-navy-900/70 border border-hud-border px-3 py-1.5 flex items-center gap-2">
        <span className="chip-dot w-1.5 h-1.5 rounded-full bg-hud-cyan inline-block" />
        <span className="text-[10px] font-mono tracking-widest text-slate-300">
          SECTOR: {region.label.toUpperCase()}
        </span>
      </div>

      <RegionStats
        regionLabel={region.label}
        startupCount={regionCompanies.length}
        totalRoles={regionCompanies.reduce((a, c) => a + c.openRoles.length, 0)}
      />
    </div>
  );
}
