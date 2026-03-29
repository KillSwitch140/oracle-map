import type { ReactNode } from 'react';
import { TopNav } from './TopNav';
import { Sidebar } from '@/features/sidebar/Sidebar';
import { CompanyDetailPanel } from '@/features/company/CompanyDetailPanel';
import { StatusFooter } from './StatusFooter';
import { useAppStore } from '@/store/useAppStore';

interface AppShellProps {
  children: ReactNode;
}

export function AppShell({ children }: AppShellProps) {
  const selectedStartup = useAppStore((s) => s.selectedStartup);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-navy-950 scanlines relative">
      <TopNav />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <main className="flex-1 overflow-hidden relative">{children}</main>
        {selectedStartup && <CompanyDetailPanel startup={selectedStartup} />}
      </div>
      <StatusFooter />
    </div>
  );
}
