import { useState, useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { Expense, Category } from '../../types';
import { exportToCSV } from '../../utils/csvExport';

interface Props {
  expenses: Expense[];
  categories: Category[];
  selectedMonth: string;
  onDeleteExpense: (id: number) => Promise<void>;
}

const MONTH_NAMES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

function fmtMoney(n: number) {
  return 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtDate(iso: string) {
  const [, m, d] = iso.split('-');
  return `${parseInt(d)} de ${MONTH_NAMES[parseInt(m) - 1]}`;
}

const PAYMENT_LABELS: Record<string, string> = {
  efectivo: 'Efectivo',
  tarjeta: 'Tarjeta',
  yape: 'Yape',
};

export default function History({ expenses, categories, selectedMonth, onDeleteExpense }: Props) {
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);
  const [deleting, setDeleting] = useState<number | null>(null);

  const filtered = useMemo(() => {
    return expenses
      .filter(e => scope === 'all' || e.date.startsWith(selectedMonth))
      .filter(e => !categoryFilter || e.category === categoryFilter);
  }, [expenses, selectedMonth, scope, categoryFilter]);

  const handleDelete = async (id: number) => {
    setDeleting(id);
    try { await onDeleteExpense(id); }
    finally { setDeleting(null); setConfirmDelete(null); }
  };

  const total = filtered.reduce((s, e) => s + e.amount, 0);

  const catColor = (name: string) => categories.find(c => c.name === name)?.color ?? '#9CA394';
  const catEmoji = (name: string) => categories.find(c => c.name === name)?.emoji ?? '';

  const panelStyle: CSSProperties = { background: 'var(--panel)', borderRadius: 14, padding: '22px 24px', boxShadow: 'var(--shadow)' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>Historial de Gastos</div>
        <button onClick={() => exportToCSV(filtered, scope === 'month' ? `gastos-${selectedMonth}` : 'gastos-todos')}
          disabled={filtered.length === 0}
          style={{ padding: '9px 18px', borderRadius: 10, border: 'none', background: 'var(--primary)', color: 'var(--panel)', fontWeight: 600, cursor: 'pointer', fontSize: 13, opacity: filtered.length === 0 ? 0.5 : 1 }}>
          Exportar CSV
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
        {/* Scope toggle */}
        <div style={{ display: 'flex', background: 'var(--panelAlt)', borderRadius: 10, padding: 3, gap: 3 }}>
          {(['month', 'all'] as const).map(s => (
            <button key={s} onClick={() => setScope(s)}
              style={{ padding: '7px 14px', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                background: s === scope ? 'var(--primary)' : 'transparent',
                color: s === scope ? 'var(--panel)' : 'var(--textMuted)' }}>
              {s === 'month' ? 'Este mes' : 'Todo'}
            </button>
          ))}
        </div>

        {/* Category select */}
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)}
          style={{ padding: '8px 12px', borderRadius: 9, border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--text)', fontSize: 13, cursor: 'pointer' }}>
          <option value="">Todas las categorías</option>
          {categories.map(c => <option key={c.id} value={c.name}>{c.emoji ? `${c.emoji} ` : ''}{c.name}</option>)}
        </select>

        {categoryFilter && (
          <button onClick={() => setCategoryFilter('')}
            style={{ fontSize: 13, color: 'var(--textMuted)', background: 'none', border: 'none', cursor: 'pointer' }}>
            Limpiar
          </button>
        )}

        <div style={{ marginLeft: 'auto', fontSize: 13, color: 'var(--textMuted)' }}>
          <strong style={{ color: 'var(--text)' }}>{filtered.length}</strong> gastos · Total: <strong style={{ color: 'var(--text)' }}>{fmtMoney(total)}</strong>
        </div>
      </div>

      {/* List */}
      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--textMuted)', fontSize: 15 }}>
          No hay gastos {categoryFilter ? 'para la categoría seleccionada' : 'registrados'}
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {filtered.map(expense => {
            const color = catColor(expense.category);
            const pmLabel = expense.paymentMethod ? PAYMENT_LABELS[expense.paymentMethod] ?? expense.paymentMethod : null;
            return (
              <div key={expense.id} style={{ ...panelStyle, padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
                {/* Color dot */}
                <div style={{ width: 10, height: 10, borderRadius: '50%', background: color, flexShrink: 0 }} />

                {/* Main info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', marginBottom: 3 }}>{expense.description}</div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    {/* Category chip */}
                    <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 8px', borderRadius: 20, background: color + '28', color, letterSpacing: '0.03em' }}>
                      {catEmoji(expense.category)}{catEmoji(expense.category) ? ' ' : ''}{expense.category}
                    </span>
                    {pmLabel && (
                      <span style={{ fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 20, background: 'var(--panelAlt)', color: 'var(--textMuted)' }}>
                        {pmLabel}
                      </span>
                    )}
                    <span style={{ fontSize: 12, color: 'var(--textMuted)' }}>{fmtDate(expense.date)}</span>
                  </div>
                  {expense.notes && (
                    <div style={{ fontSize: 12, color: 'var(--textMuted)', marginTop: 2 }}>{expense.notes}</div>
                  )}
                </div>

                {/* Amount */}
                <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)', whiteSpace: 'nowrap' }}>{fmtMoney(expense.amount)}</div>

                {/* Delete */}
                {confirmDelete === expense.id ? (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button onClick={() => handleDelete(expense.id!)} disabled={deleting === expense.id}
                      style={{ padding: '5px 12px', fontSize: 12, fontWeight: 600, borderRadius: 7, border: 'none', background: '#B5716B', color: '#fff', cursor: 'pointer' }}>
                      {deleting === expense.id ? '...' : 'Sí'}
                    </button>
                    <button onClick={() => setConfirmDelete(null)}
                      style={{ padding: '5px 12px', fontSize: 12, fontWeight: 600, borderRadius: 7, border: '1px solid var(--border)', background: 'var(--panelAlt)', color: 'var(--textMuted)', cursor: 'pointer' }}>
                      No
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmDelete(expense.id!)}
                    style={{ padding: '6px', borderRadius: 7, border: 'none', background: 'none', color: 'var(--textMuted)', cursor: 'pointer', fontSize: 16 }}>
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
