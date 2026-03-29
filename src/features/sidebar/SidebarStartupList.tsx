import { useLocation } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { useFilteredCompanies } from '@/features/map/useFilteredCompanies';
import type { Region } from '@/types';

export function SidebarStartupList() {
  const location = useLocation();
  const regionId = (location.pathname.split('/region/')[1] ?? '') as Region;
  const selectedStartup = useAppStore((s) => s.selectedStartup);
  const selectStartup = useAppStore((s) => s.selectStartup);

  const regionCompanies = useFilteredCompanies(regionId);

  return (
    <div className="flex-1 overflow-y-auto px-3 pb-2">
      {regionCompanies.length === 0 ? (
        <p className="text-[10px] font-mono text-slate-500 px-1 py-2">
          No companies match filters
        </p>
      ) : (
        <div className="flex flex-col gap-1">
          {regionCompanies.map((company) => {
            const isSelected = selectedStartup?.id === company.id;
            return (
              <button
                key={company.id}
                onClick={() => selectStartup(isSelected ? null : company)}
                className={`text-left px-2 py-2 rounded transition-all ${
                  isSelected
                    ? 'bg-hud-cyan/10 border border-hud-cyan/30'
                    : 'border border-transparent hover:bg-navy-800 hover:border-hud-border'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-xs font-mono font-semibold ${isSelected ? 'text-hud-cyan' : 'text-slate-200'}`}>
                    {company.name}
                  </span>
                  <span className={`text-[9px] font-mono tracking-wider ${isSelected ? 'text-hud-cyan' : 'text-slate-500'}`}>
                    {isSelected ? 'SELECTED' : 'VIEW'}
                  </span>
                </div>
                <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                  {company.openRoles.length} Open Roles • {company.industry}
                </p>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
