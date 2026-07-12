export type TabId = 'dashboard' | 'agregar' | 'comparacion' | 'historial';

const TABS: { id: TabId; label: string }[] = [
  { id: 'dashboard',  label: 'Dashboard' },
  { id: 'agregar',    label: 'Agregar' },
  { id: 'comparacion',label: 'Comparación' },
  { id: 'historial',  label: 'Historial' },
];

interface Props {
  activeTab: TabId;
  onTabChange: (id: TabId) => void;
}

export default function TabNav({ activeTab, onTabChange }: Props) {
  const activeIdx = TABS.findIndex(t => t.id === activeTab);
  const n = TABS.length;

  return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '6px var(--app-px) 26px var(--app-px)' }}>
      <div style={{
        position: 'relative',
        display: 'grid',
        gridTemplateColumns: `repeat(${n}, minmax(var(--tab-minw),1fr))`,
        gap: 2,
        background: 'var(--panelAlt)',
        borderRadius: 14,
        padding: 5,
        boxShadow: 'var(--shadow)',
        maxWidth: 860,
        width: '100%',
      }}>
        {/* Sliding indicator */}
        <div style={{
          position: 'absolute',
          top: 5, bottom: 5,
          left: `${(activeIdx / n) * 100}%`,
          width: `${100 / n}%`,
          background: 'var(--panel)',
          borderRadius: 10,
          boxShadow: 'var(--shadow)',
          transition: 'left 0.35s cubic-bezier(0.65,0,0.35,1)',
          pointerEvents: 'none',
        }} />
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => onTabChange(t.id)}
            style={{
              position: 'relative', zIndex: 1,
              background: 'none', border: 'none',
              padding: 'var(--tab-pad)',
              fontSize: 'var(--tab-fs)', cursor: 'pointer',
              color: t.id === activeTab ? 'var(--primary)' : 'var(--textMuted)',
              fontWeight: t.id === activeTab ? 600 : 500,
              whiteSpace: 'nowrap', borderRadius: 10,
              transition: 'color 0.25s ease',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>
    </div>
  );
}
