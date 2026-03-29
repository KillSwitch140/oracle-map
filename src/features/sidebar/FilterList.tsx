import { useAppStore } from '@/store/useAppStore';
import type { HiringCategory } from '@/types';

const CATEGORY_ICONS: Record<HiringCategory, string> = {
  Engineering: '⚡',
  Product: '◈',
  Design: '✦',
  'AI/ML': '◉',
  Sales: '▲',
  Data: '◆',
  Security: '⊙',
  Operations: '⟐',
  Marketing: '◎',
};

interface FilterListProps {
  categories: HiringCategory[];
  getCategoryCount: (cat: HiringCategory) => number;
}

export function FilterList({ categories, getCategoryCount }: FilterListProps) {
  const activeFilters = useAppStore((s) => s.activeFilters);
  const toggleFilter = useAppStore((s) => s.toggleFilter);

  return (
    <div className="flex flex-col gap-0.5 px-2 overflow-y-auto">
      {categories.map((cat) => {
        const isActive = activeFilters.includes(cat);
        const count = getCategoryCount(cat);

        return (
          <button
            key={cat}
            onClick={() => toggleFilter(cat)}
            className={`flex items-center justify-between px-2 py-1.5 rounded text-xs font-mono tracking-wide transition-all group ${
              isActive
                ? 'bg-hud-cyan/10 text-hud-cyan border border-hud-cyan/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-navy-800 border border-transparent'
            }`}
          >
            <span className="flex items-center gap-2">
              <span className={`text-[10px] ${isActive ? 'text-hud-cyan' : 'text-slate-600 group-hover:text-slate-400'}`}>
                {CATEGORY_ICONS[cat]}
              </span>
              <span className="uppercase">{cat}</span>
            </span>
            <span
              className={`text-[10px] tabular-nums ${
                isActive ? 'text-hud-cyan' : 'text-slate-600'
              }`}
            >
              {count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
