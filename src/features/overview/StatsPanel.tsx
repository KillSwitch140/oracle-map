interface StatsPanelProps {
  totalCapacity: number;
  startupCount: number;
  openRoles: number;
}

export function StatsPanel({ totalCapacity, startupCount, openRoles }: StatsPanelProps) {
  return (
    <div className="absolute bottom-4 right-4 z-10 w-48 opacity-90">
      <div className="hud-border rounded bg-panel-bg/90 p-3 backdrop-blur-sm">
        <p className="text-[9px] font-mono text-slate-400 tracking-wider mb-0.5">
          HIRING CAPACITY
        </p>
        <p className="text-xl font-mono font-bold text-hud-cyan text-glow tabular-nums">
          {totalCapacity.toLocaleString()}
        </p>

        <div className="flex gap-4 mt-2">
          <div>
            <p className="text-[9px] font-mono text-slate-400 tracking-wider">STARTUPS</p>
            <p className="text-sm font-mono font-semibold text-slate-200 tabular-nums">
              {startupCount}
            </p>
          </div>
          <div>
            <p className="text-[9px] font-mono text-slate-400 tracking-wider">ROLES</p>
            <p className="text-sm font-mono font-semibold text-status-active tabular-nums">
              +{openRoles}
            </p>
          </div>
        </div>

        <div className="mt-2 pt-2 border-t border-hud-border">
          <div className="flex flex-col gap-0.5 text-[9px] font-mono text-slate-500">
            <span className="text-hud-teal">› 5 sectors online</span>
            <span>› Live data synced</span>
            <span>› Scanning regions</span>
          </div>
        </div>
      </div>
    </div>
  );
}
