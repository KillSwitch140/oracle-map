import { useAppStore } from '@/store/useAppStore';
import { formatRegionLabel } from '@/utils/format';
import type { Company } from '@/types';

interface CompanyDetailPanelProps {
  startup: Company;
}

export function CompanyDetailPanel({ startup }: CompanyDetailPanelProps) {
  const selectStartup = useAppStore((s) => s.selectStartup);

  const regionLabel = formatRegionLabel(startup.regionId);

  return (
    <aside className="w-80 shrink-0 bg-navy-900 border-l border-hud-border flex flex-col overflow-hidden z-20">
      {/* Header */}
      <div className="px-5 pt-5 pb-4 border-b border-hud-border">
        <div className="flex items-center justify-between mb-1">
          <p className="text-[10px] font-mono text-slate-400 tracking-wider">COMPANY PROFILE</p>
          <button
            onClick={() => selectStartup(null)}
            className="text-slate-500 hover:text-hud-cyan transition-colors text-xs font-mono"
          >
            ✕ CLOSE
          </button>
        </div>
        <h2 className="font-mono text-xl font-bold text-slate-100 tracking-wide mt-2">
          {startup.name}
        </h2>
        <div className="flex items-center gap-2 mt-2">
          <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-hud-border text-slate-300">
            {startup.industry.toUpperCase()}
          </span>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-3 gap-px bg-hud-border/20">
        <StatCell label="SECTOR" value={regionLabel} />
        <StatCell label="OPEN ROLES" value={`${startup.openRolesCount} Active`} valueColor="text-status-active" />
        <StatCell label="LOCATION" value={startup.locationLabel} />
      </div>

      {/* Summary */}
      <div className="px-5 py-4 border-b border-hud-border">
        <p className="text-[10px] font-mono text-slate-400 tracking-wider mb-2">ABOUT</p>
        <p className="text-xs text-slate-300 leading-relaxed font-sans">
          {startup.shortSummary}
        </p>
      </div>

      {/* Hiring categories */}
      <div className="px-5 py-3 border-b border-hud-border">
        <p className="text-[10px] font-mono text-slate-400 tracking-wider mb-2">HIRING IN</p>
        <div className="flex flex-wrap gap-1.5">
          {startup.hiringCategories.map((cat) => (
            <span
              key={cat}
              className="text-[10px] font-mono px-2 py-0.5 rounded bg-hud-dim/50 text-hud-teal border border-hud-border"
            >
              {cat}
            </span>
          ))}
        </div>
      </div>

      {/* Open roles */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        <p className="text-[10px] font-mono text-slate-400 tracking-wider mb-3">OPEN ROLES</p>
        <div className="flex flex-col gap-2">
          {startup.openRoles.map((role, i) => (
            <div
              key={i}
              className="flex items-center justify-between p-2.5 rounded border border-hud-border bg-panel-surface hover:border-hud-border-bright transition-colors group cursor-pointer"
            >
              <div>
                <p className="text-xs font-mono text-slate-200 group-hover:text-hud-cyan transition-colors">
                  {role.title}
                </p>
                <p className="text-[10px] font-mono text-slate-500 mt-0.5">
                  {role.category}{role.locationType ? ` • ${role.locationType}` : ''}
                </p>
              </div>
              <span className="text-slate-600 group-hover:text-hud-cyan transition-colors text-xs">
                →
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="p-4 border-t border-hud-border">
        <button className="w-full py-2.5 text-sm font-mono font-bold tracking-wider bg-hud-cyan text-navy-950 rounded hover:bg-hud-teal transition-colors">
          VIEW ALL JOBS →
        </button>
        <p className="text-[9px] font-mono text-slate-500 text-center mt-2">
          Last updated recently
        </p>
      </div>
    </aside>
  );
}

function StatCell({
  label,
  value,
  valueColor = 'text-slate-200',
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <div className="px-5 py-3 bg-navy-900">
      <p className="text-[9px] font-mono text-slate-400 tracking-wider">{label}</p>
      <p className={`text-xs font-mono font-semibold mt-1 ${valueColor}`}>{value}</p>
    </div>
  );
}
