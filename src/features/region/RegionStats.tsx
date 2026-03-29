interface RegionStatsProps {
  regionLabel: string;
  startupCount: number;
  totalRoles: number;
}

export function RegionStats({ regionLabel, startupCount, totalRoles }: RegionStatsProps) {
  return (
    <div className="absolute bottom-4 left-4 z-10">
      <div className="hud-border rounded bg-panel-bg px-4 py-2 flex items-center gap-6 hud-corners relative">
        <p className="text-[10px] font-mono text-slate-500 tracking-wider flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-status-active inline-block hud-pulse" />
          LOCAL HUB STATUS: <span className="text-slate-300">{regionLabel.toUpperCase()}</span>
        </p>
        <div className="flex items-center gap-4">
          <div className="text-center">
            <p className="text-lg font-mono font-bold text-slate-200 tabular-nums">{startupCount}</p>
            <p className="text-[9px] font-mono text-slate-500">ENTITIES</p>
          </div>
          <div className="text-center">
            <p className="text-lg font-mono font-bold text-hud-cyan tabular-nums">{totalRoles}</p>
            <p className="text-[9px] font-mono text-slate-500">OPEN ROLES</p>
          </div>
        </div>
      </div>
    </div>
  );
}
