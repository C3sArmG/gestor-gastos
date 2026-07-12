import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Category, AlarmSettings, AlarmHistoryEntry, Expense } from '../../types';
import { SWATCH_PALETTE, OVER_BUDGET_COLOR } from '../../utils/theme';

interface Props {
  categories: Category[];
  expenses: Expense[];
  getLimitForCategory: (cat: string) => number;
  setLimit: (cat: string, weightPercent: number) => Promise<void>;
  totalBudget: number;
  setTotalBudget: (amount: number) => Promise<void>;
  weights: Record<string, number>;
  totalWeightAssigned: number;
  alarmSettings: AlarmSettings;
  alarmHistory: AlarmHistoryEntry[];
  onUpdateAlarmSettings: (s: AlarmSettings) => Promise<void>;
  onClearAlarmHistory: () => Promise<void>;
  onAddCategory: (name: string, color: string) => Promise<void>;
  onDeleteCategory: (id: number) => Promise<void>;
  onClose: () => void;
}

type SubTab = 'limites' | 'alarmas' | 'categorias';

function fmt(n: number) {
  return 'S/ ' + n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// ─── Límites sub-tab ──────────────────────────────────────────────────────────
function LimitesTab({
  categories, expenses, getLimitForCategory, setLimit,
  totalBudget, setTotalBudget, weights, totalWeightAssigned,
}: Pick<Props, 'categories'|'expenses'|'getLimitForCategory'|'setLimit'|'totalBudget'|'setTotalBudget'|'weights'|'totalWeightAssigned'>) {
  const [budgetInput, setBudgetInput] = useState(String(totalBudget));

  const saveBudget = () => {
    const v = parseFloat(budgetInput);
    if (v > 0) setTotalBudget(Math.round(v * 100) / 100);
    else setBudgetInput(String(totalBudget));
  };

  const spentMap: Record<string, number> = {};
  expenses.forEach(e => { spentMap[e.category] = (spentMap[e.category] ?? 0) + e.amount; });

  const overAssigned = totalWeightAssigned > 100;
  const assignedAmount = totalBudget * (totalWeightAssigned / 100);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, maxWidth: 820 }}>
      {/* Total budget card */}
      <div style={{ background: 'var(--panel)', borderRadius: 14, padding: '22px 26px', boxShadow: 'var(--shadow)' }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--textMuted)', marginBottom: 14 }}>
          PRESUPUESTO MENSUAL TOTAL
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <span style={{ fontSize: 22, fontWeight: 700, color: 'var(--textMuted)' }}>S/</span>
          <input
            type="number" min="1" step="any"
            value={budgetInput}
            onChange={e => setBudgetInput(e.target.value)}
            onBlur={saveBudget}
            onKeyDown={e => { if (e.key === 'Enter') saveBudget(); }}
            className="budget-input"
            style={{
              fontSize: 'var(--budget-fs)', fontWeight: 700, color: 'var(--text)',
              background: 'var(--panelAlt)', border: '1.5px solid var(--border)',
              borderRadius: 10, padding: '8px 14px', width: 180, outline: 'none',
            }}
          />
        </div>

        {/* Distribution bar */}
        <div style={{ height: 10, background: 'var(--panelAlt)', borderRadius: 5, overflow: 'hidden', marginBottom: 10 }}>
          <div style={{
            width: `${Math.min(totalWeightAssigned, 100)}%`, height: '100%',
            background: overAssigned ? OVER_BUDGET_COLOR : 'var(--primary)',
            borderRadius: 5, transition: 'width 0.4s ease',
          }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, color: overAssigned ? OVER_BUDGET_COLOR : 'var(--textMuted)' }}>
          <span>
            {overAssigned ? '⚠ ' : ''}Asignado: {totalWeightAssigned.toFixed(1)}% ({fmt(assignedAmount)})
          </span>
          <span style={{ color: 'var(--textMuted)' }}>
            Sin asignar: {Math.max(0, 100 - totalWeightAssigned).toFixed(1)}% ({fmt(Math.max(0, totalBudget - assignedAmount))})
          </span>
        </div>
      </div>

      {/* Per-category rows */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: 'var(--textMuted)' }}>
          PESO POR CATEGORÍA
        </div>
        {categories.map(c => {
          const spent = spentMap[c.name] ?? 0;
          const weight = weights[c.name] ?? 0;
          const catLimit = getLimitForCategory(c.name);
          const rawPct = catLimit > 0 ? Math.round((spent / catLimit) * 100) : 0;
          const over = catLimit > 0 && spent > catLimit;
          const barColor = over ? OVER_BUDGET_COLOR : c.color;

          return (
            <WeightCard
              key={c.name}
              cat={c}
              weight={weight}
              catLimit={catLimit}
              spent={spent}
              rawPct={rawPct}
              barColor={barColor}
              onSave={w => setLimit(c.name, w)}
            />
          );
        })}
      </div>
    </div>
  );
}

function WeightCard({ cat, weight, catLimit, spent, rawPct, barColor, onSave }: {
  cat: Category;
  weight: number;
  catLimit: number;
  spent: number;
  rawPct: number;
  barColor: string;
  onSave: (w: number) => Promise<void>;
}) {
  const [value, setValue] = useState(String(weight));

  const save = () => {
    const v = parseFloat(value);
    if (!isNaN(v) && v >= 0 && v <= 100) onSave(Math.round(v * 10) / 10);
    else setValue(String(weight));
  };

  return (
    <div style={{ background: 'var(--panel)', borderRadius: 14, padding: '18px 22px', boxShadow: 'var(--shadow)' }}>
      <div className="weight-card-row" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        {/* Category label */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1 }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: cat.color, flexShrink: 0 }} />
          <span style={{ fontWeight: 600, fontSize: 15, color: 'var(--text)' }}>
            {cat.emoji ? `${cat.emoji} ` : ''}{cat.name}
          </span>
        </div>
        {/* Weight input + derived S/ */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <input
            type="number" min="0" max="100" step="0.5"
            value={value}
            onChange={e => setValue(e.target.value)}
            onBlur={save}
            onKeyDown={e => { if (e.key === 'Enter') save(); }}
            style={{
              width: 64, padding: '5px 8px', borderRadius: 8, textAlign: 'right',
              border: '1px solid var(--border)', background: 'var(--panelAlt)',
              color: 'var(--text)', fontSize: 14, fontWeight: 600,
            }}
          />
          <span style={{ fontSize: 13, color: 'var(--textMuted)' }}>%</span>
          <span style={{ fontSize: 13, color: 'var(--textMuted)', minWidth: 80, textAlign: 'right' }}>
            → {catLimit > 0 ? fmt(catLimit) : 'S/ 0.00'}
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: 6, background: 'var(--panelAlt)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{
          width: `${Math.min(rawPct, 100)}%`, height: '100%',
          background: barColor, borderRadius: 3, transition: 'width 0.4s ease',
        }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 5, fontSize: 12, color: 'var(--textMuted)' }}>
        <span>{fmt(spent)} gastado</span>
        <span>{rawPct}%</span>
      </div>
    </div>
  );
}

// ─── Alarmas sub-tab ──────────────────────────────────────────────────────────
function AlarmasTab({ categories, expenses, getLimitForCategory, alarmSettings, alarmHistory, onUpdateAlarmSettings, onClearAlarmHistory }: Pick<Props, 'categories'|'expenses'|'getLimitForCategory'|'alarmSettings'|'alarmHistory'|'onUpdateAlarmSettings'|'onClearAlarmHistory'>) {
  const spentMap: Record<string, number> = {};
  expenses.forEach(e => { spentMap[e.category] = (spentMap[e.category] ?? 0) + e.amount; });

  const [localThresholds, setLocalThresholds] = useState<Record<string, string>>(() => {
    const result: Record<string, string> = {};
    categories.forEach(c => {
      result[c.name] = String(alarmSettings.categoryThresholds[c.name] ?? alarmSettings.warningThreshold);
    });
    return result;
  });

  const saveThreshold = async (catName: string, val: string) => {
    const n = parseInt(val);
    if (isNaN(n)) return;
    const clamped = Math.max(0, Math.min(200, n));
    const newThresholds = { ...alarmSettings.categoryThresholds, [catName]: clamped };
    await onUpdateAlarmSettings({ ...alarmSettings, categoryThresholds: newThresholds });
  };

  const alarmRows = categories.map(c => {
    const spent = spentMap[c.name] ?? 0;
    const limit = getLimitForCategory(c.name);
    const pct = limit > 0 ? Math.round((spent / limit) * 100) : 0;
    const threshold = alarmSettings.categoryThresholds[c.name] ?? alarmSettings.warningThreshold;
    let status: 'over' | 'warn' | 'ok' = 'ok';
    if (limit > 0 && pct >= 100) status = 'over';
    else if (limit > 0 && pct >= threshold) status = 'warn';
    return { c, spent, limit, pct, threshold, status };
  });

  const activeAlarms = alarmRows.filter(a => a.status !== 'ok');

  const statusColor = (s: 'over' | 'warn' | 'ok') =>
    s === 'over' ? OVER_BUDGET_COLOR : s === 'warn' ? '#B99B72' : 'var(--primary)';
  const statusLabel = (s: 'over' | 'warn' | 'ok') =>
    s === 'over' ? 'Límite excedido' : s === 'warn' ? 'Cerca del límite' : 'Dentro del límite';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24, maxWidth: 820 }}>
      {activeAlarms.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--textMuted)', letterSpacing: '0.06em' }}>ALARMAS ACTIVAS</div>
          {activeAlarms.map(({ c, status, pct }) => (
            <div key={c.name} style={{ background: 'var(--panel)', borderLeft: `3px solid ${statusColor(status)}`, borderRadius: 10, padding: '14px 18px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: 'var(--shadow)' }}>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{c.name}</div>
              <div style={{ fontSize: 13, color: 'var(--textMuted)' }}>{statusLabel(status)} · {pct}%</div>
            </div>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--textMuted)', letterSpacing: '0.06em' }}>UMBRALES POR CATEGORÍA</div>
        {alarmRows.map(({ c, spent, limit, pct }) => (
          <div key={c.name} style={{ background: 'var(--panel)', borderRadius: 14, padding: '16px 22px', boxShadow: 'var(--shadow)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>
              <div style={{ width: 9, height: 9, borderRadius: '50%', background: c.color }} />
              {c.name}
            </div>
            <div style={{ fontSize: 13, color: 'var(--textMuted)' }}>{fmt(spent)} / {fmt(limit)}</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontSize: 13, color: 'var(--textMuted)' }}>Aviso al</span>
              <input type="number" value={localThresholds[c.name] ?? String(alarmSettings.warningThreshold)}
                onChange={e => setLocalThresholds(p => ({ ...p, [c.name]: e.target.value }))}
                onBlur={() => saveThreshold(c.name, localThresholds[c.name] ?? '')}
                onKeyDown={e => { if (e.key === 'Enter') saveThreshold(c.name, localThresholds[c.name] ?? ''); }}
                style={{ width: 56, padding: '6px 8px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', fontSize: 13, textAlign: 'right' }}
              />
              <span style={{ fontSize: 13, color: 'var(--textMuted)' }}>% · {pct}% actual</span>
            </div>
          </div>
        ))}
      </div>

      {alarmHistory.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--textMuted)', letterSpacing: '0.06em' }}>HISTORIAL ({alarmHistory.length}/50)</div>
            <button onClick={onClearAlarmHistory} style={{ fontSize: 13, color: OVER_BUDGET_COLOR, background: 'none', border: 'none', cursor: 'pointer' }}>Limpiar</button>
          </div>
          <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {alarmHistory.map((h, i) => (
              <div key={h.id ?? i} style={{ background: 'var(--panelAlt)', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: 'var(--textMuted)' }}>
                <span style={{ color: h.type === 'danger' ? OVER_BUDGET_COLOR : '#B99B72', fontWeight: 600 }}>{h.type === 'danger' ? '🔴' : '🟡'} </span>
                {h.message}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Categorías sub-tab ───────────────────────────────────────────────────────
function CategoriasTab({ categories, onAddCategory, onDeleteCategory }: Pick<Props, 'categories'|'onAddCategory'|'onDeleteCategory'>) {
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState(SWATCH_PALETTE[0]);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) return;
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      setError('Ya existe esa categoría');
      return;
    }
    setAdding(true);
    setError('');
    try {
      await onAddCategory(name, newColor);
      setNewName('');
    } catch { setError('Error al agregar'); }
    finally { setAdding(false); }
  };

  return (
    <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div style={{ background: 'var(--panel)', borderRadius: 14, padding: 24, boxShadow: 'var(--shadow)' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--textMuted)', marginBottom: 14, letterSpacing: '0.06em' }}>NUEVA CATEGORÍA</div>
        <form onSubmit={handleAdd}>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
            <input type="text" value={newName} onChange={e => { setNewName(e.target.value); setError(''); }}
              placeholder="Nombre de categoría"
              style={{ flex: 1, minWidth: 160, padding: '10px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', fontSize: 14 }}
            />
            <button type="submit" disabled={!newName.trim() || adding}
              style={{ padding: '10px 20px', borderRadius: 8, border: 'none', background: 'var(--primary)', color: 'var(--bg)', fontWeight: 600, cursor: 'pointer', opacity: !newName.trim() ? 0.6 : 1, flexShrink: 0 }}>
              Agregar
            </button>
          </div>
          {error && <p style={{ fontSize: 13, color: OVER_BUDGET_COLOR, marginBottom: 10 }}>{error}</p>}
          <div style={{ display: 'flex', gap: 8 }}>
            {SWATCH_PALETTE.map(color => (
              <button key={color} type="button" onClick={() => setNewColor(color)}
                style={{ width: 24, height: 24, borderRadius: '50%', background: color, border: `2px solid ${color === newColor ? 'var(--text)' : 'transparent'}`, cursor: 'pointer' }}
              />
            ))}
          </div>
        </form>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {categories.map(c => (
          <div key={c.id} style={{ background: 'var(--panel)', borderRadius: 12, padding: '14px 18px', boxShadow: 'var(--shadow)', display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: c.color }} />
            <div style={{ flex: 1, fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{c.name}</div>
            <button onClick={() => onDeleteCategory(c.id!)}
              style={{ border: 'none', background: 'none', color: 'var(--textMuted)', cursor: 'pointer', fontSize: 13 }}>
              Eliminar
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main modal ───────────────────────────────────────────────────────────────
export default function SettingsModal(props: Props) {
  const [subTab, setSubTab] = useState<SubTab>('limites');
  const SUB_TABS: { id: SubTab; label: string }[] = [
    { id: 'limites', label: 'Límites' },
    { id: 'alarmas', label: 'Alarmas' },
    { id: 'categorias', label: 'Categorías' },
  ];

  return (
    <div
      onClick={props.onClose}
      className="settings-overlay"
      style={{ position: 'fixed', inset: 0, background: 'rgba(20,22,18,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 50, padding: 24 }}
    >
      <div
        onClick={e => e.stopPropagation()}
        className="settings-modal"
        style={{ background: 'var(--panel)', borderRadius: 16, boxShadow: 'var(--shadow)', width: '100%', maxWidth: 760, maxHeight: '85vh', overflowY: 'auto', padding: 32 }}
      >
        {/* Header */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)' }}>Configuración</div>
          <button onClick={props.onClose}
            style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', cursor: 'pointer', fontSize: 15 }}>
            ×
          </button>
        </div>

        {/* Sub-tab nav */}
        <div style={{ display: 'flex', background: 'var(--panelAlt)', borderRadius: 10, padding: 4, gap: 2, marginBottom: 24 }}>
          {SUB_TABS.map(t => (
            <button key={t.id} onClick={() => setSubTab(t.id)}
              style={{ flex: 1, padding: '9px 14px', border: 'none', borderRadius: 7, fontSize: 14, fontWeight: 600, cursor: 'pointer', background: t.id === subTab ? 'var(--primary)' : 'transparent', color: t.id === subTab ? 'var(--panel)' : 'var(--textMuted)' }}>
              {t.label}
            </button>
          ))}
        </div>

        {subTab === 'limites' && (
          <LimitesTab
            categories={props.categories}
            expenses={props.expenses}
            getLimitForCategory={props.getLimitForCategory}
            setLimit={props.setLimit}
            totalBudget={props.totalBudget}
            setTotalBudget={props.setTotalBudget}
            weights={props.weights}
            totalWeightAssigned={props.totalWeightAssigned}
          />
        )}
        {subTab === 'alarmas' && (
          <AlarmasTab
            categories={props.categories}
            expenses={props.expenses}
            getLimitForCategory={props.getLimitForCategory}
            alarmSettings={props.alarmSettings}
            alarmHistory={props.alarmHistory}
            onUpdateAlarmSettings={props.onUpdateAlarmSettings}
            onClearAlarmHistory={props.onClearAlarmHistory}
          />
        )}
        {subTab === 'categorias' && (
          <CategoriasTab
            categories={props.categories}
            onAddCategory={props.onAddCategory}
            onDeleteCategory={props.onDeleteCategory}
          />
        )}
      </div>
    </div>
  );
}
