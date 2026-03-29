import { Link, useLocation } from 'react-router-dom';

const navLinks = [
  { label: 'MAP', to: '/' },
  { label: 'INTEL', to: '/' },
  { label: 'HUBS', to: '/' },
];

export function TopNav() {
  const location = useLocation();
  const isOverview = location.pathname === '/';

  return (
    <header className="flex items-center justify-between h-12 px-4 bg-navy-900 border-b border-hud-border shrink-0 z-30">
      <div className="flex items-center gap-6">
        <Link to="/" className="font-mono font-bold text-sm tracking-widest text-hud-cyan text-glow">
          SECTOR 416 COMMAND
        </Link>
        <nav className="flex items-center gap-1 ml-4">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              to={link.to}
              className={`px-3 py-1 text-xs font-mono tracking-wider transition-colors ${
                link.label === 'MAP' && isOverview
                  ? 'text-hud-cyan bg-hud-glow rounded'
                  : 'text-slate-400 hover:text-hud-cyan'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded bg-navy-800 border border-hud-border">
          <span className="text-slate-500 text-xs font-mono">Q</span>
          <span className="text-slate-500 text-xs font-mono">LOCATE SECTOR / COMPANY...</span>
        </div>
        <div className="flex items-center gap-3">
          <button className="text-slate-400 hover:text-hud-cyan transition-colors">
            <BellIcon />
          </button>
          <button className="text-slate-400 hover:text-hud-cyan transition-colors">
            <GearIcon />
          </button>
          <div className="w-7 h-7 rounded bg-hud-dim border border-hud-border flex items-center justify-center">
            <span className="text-xs font-mono text-hud-cyan">G</span>
          </div>
        </div>
      </div>
    </header>
  );
}

function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}
