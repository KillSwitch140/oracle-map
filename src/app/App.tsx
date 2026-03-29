import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { AppShell } from '@/components/AppShell';

const OverviewScreen = lazy(async () => ({
  default: (await import('@/features/overview/OverviewScreen')).OverviewScreen,
}));

const RegionScreen = lazy(async () => ({
  default: (await import('@/features/region/RegionScreen')).RegionScreen,
}));

export function App() {
  return (
    <AppShell>
      <Suspense fallback={<RouteLoadingState />}>
        <Routes>
          <Route path="/" element={<OverviewScreen />} />
          <Route path="/region/:regionId" element={<RegionScreen />} />
        </Routes>
      </Suspense>
    </AppShell>
  );
}

function RouteLoadingState() {
  return (
    <div className="flex items-center justify-center h-full">
      <span className="font-mono text-[11px] text-hud-cyan/40 tracking-widest animate-pulse">
        LOADING MODULE...
      </span>
    </div>
  );
}
