import type { CSSProperties } from 'react';

interface Props {
  isDark: boolean;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  userName?: string;
  onLogout?: () => void;
}

export default function Header({ isDark, onToggleTheme, onOpenSettings, userName, onLogout }: Props) {
  const btn: CSSProperties = {
    width: 40, height: 40, borderRadius: '50%',
    border: '1px solid var(--border)', background: 'var(--panel)',
    cursor: 'pointer', boxShadow: 'var(--shadow)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--app-header-pt) var(--app-px) 20px var(--app-px)' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        <div style={{ fontSize: 'var(--header-title-fs)', fontWeight: 700, letterSpacing: '-0.01em', color: 'var(--text)' }}>Gestor de Gastos</div>
        <div className="hide-mobile" style={{ fontSize: 14, color: 'var(--textMuted)' }}>Control financiero personal</div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        {/* User + logout */}
        {userName && onLogout && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="hide-mobile" style={{ fontSize: 13, color: 'var(--textMuted)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</span>
            <button onClick={onLogout} title="Cerrar sesión"
              style={{ ...btn, width: 'auto', padding: '0 12px', borderRadius: 10, fontSize: 12, fontWeight: 600, color: 'var(--textMuted)' }}>
              Salir
            </button>
          </div>
        )}
        {/* Settings — gear icon */}
        <button onClick={onOpenSettings} title="Configuración" style={btn}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--text)' }}>
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
        {/* Theme toggle */}
        <button onClick={onToggleTheme} style={{ ...btn, fontSize: 16, color: 'var(--text)' }}>
          {isDark ? '☀' : '☾'}
        </button>
      </div>
    </div>
  );
}
