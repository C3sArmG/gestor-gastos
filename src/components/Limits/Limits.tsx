import { useState, useMemo } from 'react';
import type { Expense, AlarmSettings } from '../../types';
import ProgressBar from '../UI/ProgressBar';
import Badge from '../UI/Badge';
import { fmt } from '../../utils/formatters';

interface Props {
  categories: string[];
  expenses: Expense[];
  getLimitForCategory: (cat: string) => number;
  setLimit: (cat: string, amount: number) => Promise<void>;
  alarmSettings: AlarmSettings;
}

interface LimitCardProps {
  category: string;
  limit: number;
  spent: number;
  alarmSettings: AlarmSettings;
  onSave: (amount: number) => Promise<void>;
}

function LimitCard({ category, limit, spent, alarmSettings, onSave }: LimitCardProps) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(String(limit));
  const [saving, setSaving] = useState(false);

  const pct = limit > 0 ? (spent / limit) * 100 : 0;
  const status =
    pct >= alarmSettings.dangerThreshold ? 'danger' :
    pct >= alarmSettings.warningThreshold ? 'warning' : 'success';

  const statusLabel = status === 'danger' ? '🔴 Límite superado'
    : status === 'warning' ? '🟡 Cerca del límite'
    : '🟢 Bajo control';

  const exceeded = spent - limit;

  const handleSave = async () => {
    const n = parseFloat(value);
    if (isNaN(n) || n <= 0) return;
    setSaving(true);
    try {
      await onSave(Math.round(n * 100) / 100);
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 shadow-sm">
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 text-sm">{category}</h3>
        <Badge variant={status}>{statusLabel}</Badge>
      </div>

      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg font-bold text-slate-900 dark:text-white">S/ {fmt.money(spent)}</span>
        <span className="text-xs text-slate-400 dark:text-slate-500">/</span>
        {editing ? (
          <div className="flex items-center gap-1">
            <span className="text-xs text-slate-500">S/</span>
            <input
              type="number"
              min="1"
              step="0.01"
              value={value}
              onChange={e => setValue(e.target.value)}
              className="w-24 rounded-lg border border-indigo-400 px-2 py-1 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              autoFocus
              onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') { setEditing(false); setValue(String(limit)); } }}
            />
            <button onClick={handleSave} disabled={saving} className="text-xs px-2 py-1 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition">
              {saving ? '...' : '✓'}
            </button>
            <button onClick={() => { setEditing(false); setValue(String(limit)); }} className="text-xs px-2 py-1 bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-300 dark:hover:bg-slate-500 transition">
              ✕
            </button>
          </div>
        ) : (
          <button
            onClick={() => { setEditing(true); setValue(String(limit)); }}
            className="text-sm text-slate-500 dark:text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition flex items-center gap-1"
          >
            S/ {fmt.money(limit)}
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
        )}
      </div>

      <ProgressBar
        percentage={pct}
        warningThreshold={alarmSettings.warningThreshold}
        dangerThreshold={alarmSettings.dangerThreshold}
      />

      <div className="flex items-center justify-between mt-2">
        <span className="text-xs text-slate-500 dark:text-slate-400">{fmt.percent(pct)} utilizado</span>
        {exceeded > 0 && (
          <span className="text-xs font-medium text-red-600 dark:text-red-400">
            Excede S/ {fmt.money(exceeded)}
          </span>
        )}
      </div>
    </div>
  );
}

export default function Limits({ categories, expenses, getLimitForCategory, setLimit, alarmSettings }: Props) {
  const spentMap = useMemo(() => {
    const m: Record<string, number> = {};
    expenses.forEach(e => { m[e.category] = (m[e.category] ?? 0) + e.amount; });
    return m;
  }, [expenses]);

  const sortedCats = useMemo(() => {
    return [...categories].sort((a, b) => {
      const pctA = (spentMap[a] ?? 0) / getLimitForCategory(a);
      const pctB = (spentMap[b] ?? 0) / getLimitForCategory(b);
      return pctB - pctA;
    });
  }, [categories, spentMap, getLimitForCategory]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Límites Mensuales</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">Mes actual · Haz clic en el monto para editar</p>
      </div>

      {categories.length === 0 ? (
        <p className="text-center text-slate-400 dark:text-slate-500 py-12">No hay categorías configuradas</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedCats.map(cat => (
            <LimitCard
              key={cat}
              category={cat}
              limit={getLimitForCategory(cat)}
              spent={spentMap[cat] ?? 0}
              alarmSettings={alarmSettings}
              onSave={amount => setLimit(cat, amount)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
