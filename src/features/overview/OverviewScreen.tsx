import { RegionMap } from './RegionMap';
import { StatsPanel } from './StatsPanel';
import { companies } from '@/data/companies';

export function OverviewScreen() {
  const totalRoles = companies.reduce((acc, c) => acc + c.openRoles.length, 0);

  return (
    <div className="relative w-full h-full overflow-hidden grid-overlay">
      <StatsPanel
        totalCapacity={14209}
        startupCount={companies.length}
        openRoles={totalRoles}
      />

      <div className="absolute inset-0 flex items-center justify-center">
        <RegionMap />
      </div>

      <div className="absolute bottom-4 left-14 font-mono text-[10px] text-slate-600 pointer-events-none">
        COORD: 43.6532° N, 79.3832° W
      </div>
    </div>
  );
}
