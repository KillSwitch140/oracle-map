import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAppStore } from '@/store/useAppStore';
import { companies } from '@/data/companies';
import { FilterList } from './FilterList';
import { SidebarStartupList } from './SidebarStartupList';
import type { HiringCategory } from '@/types';

const ALL_CATEGORIES: HiringCategory[] = [
  'Engineering',
  'Product',
  'Design',
  'AI/ML',
  'Sales',
  'Data',
  'Security',
  'Operations',
  'Marketing',
];

export function Sidebar() {
  const location = useLocation();
  const isRegionView = location.pathname.startsWith('/region/');
  const activeFilters = useAppStore((s) => s.activeFilters);
  const clearFilters = useAppStore((s) => s.clearFilters);

  const categoryCounts = useMemo(() => {
    const counts = ALL_CATEGORIES.reduce((acc, cat) => {
      acc[cat] = 0;
      return acc;
    }, {} as Record<HiringCategory, number>);

    for (const company of companies) {
      for (const category of company.hiringCategories) {
        counts[category] += 1;
      }
    }

    return counts;
  }, []);

  const getCategoryCount = (cat: HiringCategory) => categoryCounts[cat];

  return (
    <aside className="w-56 shrink-0 bg-navy-900 border-r border-hud-border flex flex-col overflow-hidden z-20">
      <div className="px-4 pt-4 pb-3">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-hud-cyan text-sm">⟐</span>
          <h2 className="font-mono text-xs font-bold tracking-widest text-slate-200">
            MISSION LOG
          </h2>
        </div>
        <p className="text-[10px] font-mono text-slate-400 tracking-wide">
          {isRegionView ? 'Scanning region...' : 'Hiring overview active'}
        </p>
      </div>

      <div className="px-3 mb-2">
        <p className="text-[10px] font-mono text-slate-400 tracking-wider mb-2 px-1">
          {isRegionView ? 'FILTER ROLES' : 'FILTER BY CATEGORY'}
        </p>
      </div>

      <FilterList
        categories={ALL_CATEGORIES}
        getCategoryCount={getCategoryCount}
      />

      {isRegionView && (
        <div className="flex-1 overflow-hidden flex flex-col mt-2 border-t border-hud-border">
          <div className="px-4 py-3">
            <p className="text-[10px] font-mono text-slate-400 tracking-wider">
              COMPANIES IN REGION
            </p>
          </div>
          <SidebarStartupList />
        </div>
      )}

      <div className="mt-auto p-3 border-t border-hud-border">
        <button
          className="w-full py-2 text-xs font-mono font-semibold tracking-wider bg-hud-cyan text-navy-950 rounded hover:bg-hud-teal transition-colors"
          onClick={clearFilters}
        >
          {activeFilters.length > 0 ? 'CLEAR FILTERS' : 'HIRING OVERVIEW'}
        </button>
        <div className="flex items-center gap-3 mt-3 text-[10px] font-mono text-slate-500">
          <span className="flex items-center gap-1">
            <span className="text-status-active">●</span> Live data
          </span>
          <span className="flex items-center gap-1">
            <span className="text-hud-teal">⊞</span> Updated today
          </span>
        </div>
      </div>
    </aside>
  );
}
