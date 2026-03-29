import type { Company } from '@/types';

interface MapPopupProps {
  company: Company;
  onViewDetails: () => void;
}

export function MapPopup({ company, onViewDetails }: MapPopupProps) {
  return (
    <div className="w-60 bg-navy-900 border border-hud-border-bright rounded-lg p-3 shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-mono text-sm font-bold text-slate-100">
          {company.name}
        </h3>
      </div>

      <p className="text-[10px] font-mono text-hud-teal mb-2">
        {company.industry.toUpperCase()} • {company.locationLabel.toUpperCase()}
      </p>

      {/* Info rows */}
      <div className="flex flex-col gap-1 text-[10px] font-mono text-slate-300">
        <span className="flex items-center gap-1.5">
          <span className="text-slate-500">▲</span>
          {company.openRoles.length} Open Roles
        </span>
      </div>

      {/* CTA */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onViewDetails();
        }}
        className="mt-3 w-full py-1.5 text-[10px] font-mono font-semibold tracking-wider bg-hud-cyan text-navy-950 rounded hover:bg-hud-teal transition-colors"
      >
        OPEN COMPANY
      </button>
    </div>
  );
}
