import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { Expense, Category } from '../../types';
import { VARIATION_UP_COLOR } from '../../utils/theme';

interface Props {
  expenses: Expense[];
  categories: Category[];
  selectedMonth: string;
  compareRange: 3 | 6 | 12;
  onCompareRangeChange: (r: 3 | 6 | 12) => void;
}

const MONTH_NAMES_SHORT = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];

function fmtMoney(n: number) {
  return 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function monthsUpTo(anchor: string, count: number): string[] {
  const [ay, am] = anchor.split('-').map(Number);
  const result: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    let m = am - i;
    let y = ay;
    while (m <= 0) { m += 12; y--; }
    result.push(`${y}-${String(m).padStart(2, '0')}`);
  }
  return result;
}

function shortLabel(ym: string) {
  const [, m] = ym.split('-').map(Number);
  return MONTH_NAMES_SHORT[m - 1];
}

export default function Comparison({ expenses, categories, selectedMonth, compareRange, onCompareRangeChange }: Props) {
  const months = useMemo(() => monthsUpTo(selectedMonth, compareRange), [selectedMonth, compareRange]);

  const { byMonth, totals, catNames } = useMemo(() => {
    const byMonth: Record<string, Record<string, number>> = {};
    const catSet = new Set<string>();
    months.forEach(m => { byMonth[m] = {}; });
    expenses.forEach(e => {
      const m = e.date.substring(0, 7);
      if (!byMonth[m]) return;
      byMonth[m][e.category] = (byMonth[m][e.category] ?? 0) + e.amount;
      catSet.add(e.category);
    });
    const totals = months.map(m => Object.values(byMonth[m]).reduce((s, v) => s + v, 0));
    return { byMonth, totals, catNames: [...catSet].sort() };
  }, [expenses, months]);

  const totalAccumulated = totals.reduce((s, v) => s + v, 0);
  const withData = totals.filter(v => v > 0);
  const avgMonthly = withData.length > 0 ? totalAccumulated / withData.length : 0;
  const maxIdx = totals.indexOf(Math.max(...totals, 0));
  const last = totals[totals.length - 1] ?? 0;
  const prev = totals[totals.length - 2] ?? 0;
  const variation = prev > 0 ? ((last - prev) / prev) * 100 : null;
  const maxBar = Math.max(...totals, 1);

  const panelStyle: CSSProperties = {
    background: 'var(--panel)', borderRadius: 14, padding: 'var(--card-pad)', boxShadow: 'var(--shadow)',
  };
  const cardStyle: CSSProperties = {
    ...panelStyle,
    display: 'flex', flexDirection: 'column', justifyContent: 'center',
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Header + range toggle */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)' }}>Análisis Comparativo</div>
        <div style={{ display: 'flex', background: 'var(--panelAlt)', borderRadius: 10, padding: 4, gap: 4 }}>
          {([3, 6, 12] as const).map(r => (
            <button key={r} onClick={() => onCompareRangeChange(r)}
              style={{ padding: '8px 14px', border: 'none', borderRadius: 7, fontSize: 13, fontWeight: 600, cursor: 'pointer',
                background: r === compareRange ? 'var(--primary)' : 'transparent',
                color: r === compareRange ? 'var(--panel)' : 'var(--textMuted)' }}>
              {r} meses
            </button>
          ))}
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'var(--grid-4)', gap: 'var(--stat-gap)' }}>
        {[
          { label: 'TOTAL ACUMULADO',    value: fmtMoney(totalAccumulated) },
          { label: 'PROMEDIO MENSUAL',   value: fmtMoney(avgMonthly) },
          { label: 'MAYOR GASTO',        value: totals[maxIdx] > 0 ? shortLabel(months[maxIdx]) : '—' },
          { label: 'VARIACIÓN vs ANT.',  value: variation !== null ? `${variation > 0 ? '+' : ''}${variation.toFixed(1)}%` : '—',
            color: variation !== null ? (variation > 0 ? VARIATION_UP_COLOR : '#7C9473') : 'var(--text)' },
        ].map(card => (
          <div key={card.label} style={cardStyle}>
            <div style={{ fontSize: 11, letterSpacing: '0.06em', fontWeight: 600, color: 'var(--textMuted)' }}>{card.label}</div>
            <div style={{ fontSize: 'var(--comp-stat-fs)', fontWeight: 700, marginTop: 8, color: card.color ?? 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.value}</div>
          </div>
        ))}
      </div>

      {/* Bar chart */}
      <div style={panelStyle}>
        <div style={{ fontSize: 11, letterSpacing: '0.06em', fontWeight: 600, color: 'var(--textMuted)', marginBottom: 20 }}>
          GASTO TOTAL POR MES
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 180 }}>
          {months.map((m, i) => {
            const total = totals[i];
            const pct = maxBar > 0 ? (total / maxBar) * 100 : 0;
            const isLast = i === months.length - 1;
            return (
              <div key={m} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, height: '100%', justifyContent: 'flex-end' }}>
                <div style={{ fontSize: 11, color: 'var(--textMuted)', fontWeight: 600 }}>
                  {total > 0 ? 'S/ ' + (total / 1000).toFixed(1) + 'k' : ''}
                </div>
                <div style={{ width: '100%', height: `${Math.max(pct, 2)}%`, borderRadius: '6px 6px 2px 2px',
                  background: isLast ? 'var(--primary)' : 'var(--primaryLight)', transition: 'height 0.4s ease' }} />
                <div style={{ fontSize: 11, color: 'var(--textMuted)', textTransform: 'capitalize' }}>{shortLabel(m)}</div>
              </div>
            );
          })}
        </div>
        {variation !== null && (
          <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 600, marginTop: 12,
            color: variation > 0 ? VARIATION_UP_COLOR : '#7C9473' }}>
            {variation > 0 ? '▲' : '▼'} {Math.abs(variation).toFixed(1)}% vs mes anterior
          </div>
        )}
      </div>

      {/* Category table */}
      {catNames.length > 0 && (
        <div style={{ ...panelStyle, overflowX: 'auto' }}>
          <div style={{ fontSize: 11, letterSpacing: '0.06em', fontWeight: 600, color: 'var(--textMuted)', marginBottom: 16 }}>
            TABLA POR CATEGORÍA
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ textAlign: 'left', paddingBottom: 10, paddingRight: 16, color: 'var(--textMuted)', fontWeight: 600, whiteSpace: 'nowrap' }}>Categoría</th>
                {months.map(m => (
                  <th key={m} style={{ textAlign: 'right', paddingBottom: 10, paddingLeft: 10, color: 'var(--textMuted)', fontWeight: 600, textTransform: 'capitalize' }}>{shortLabel(m)}</th>
                ))}
                <th style={{ textAlign: 'right', paddingBottom: 10, paddingLeft: 12, color: 'var(--primary)', fontWeight: 700 }}>Total</th>
              </tr>
            </thead>
            <tbody>
              {catNames.map(cat => {
                const catColor = categories.find(c => c.name === cat)?.color ?? '#9CA394';
                const rowTotal = months.reduce((s, m) => s + (byMonth[m]?.[cat] ?? 0), 0);
                return (
                  <tr key={cat} style={{ borderTop: '1px solid var(--border)' }}>
                    <td style={{ paddingTop: 10, paddingBottom: 10, paddingRight: 16, fontWeight: 600, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
                      {categories.find(c => c.name === cat)?.emoji
                        ? <span style={{ fontSize: 14 }}>{categories.find(c => c.name === cat)!.emoji}</span>
                        : <div style={{ width: 8, height: 8, borderRadius: '50%', background: catColor, flexShrink: 0 }} />
                      }
                      {cat}
                    </td>
                    {months.map(m => {
                      const val = byMonth[m]?.[cat] ?? 0;
                      return (
                        <td key={m} style={{ paddingTop: 10, paddingBottom: 10, paddingLeft: 10, textAlign: 'right', color: val > 0 ? 'var(--text)' : 'var(--textMuted)' }}>
                          {val > 0 ? fmtMoney(val) : '—'}
                        </td>
                      );
                    })}
                    <td style={{ paddingTop: 10, paddingBottom: 10, paddingLeft: 12, textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                      {fmtMoney(rowTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr style={{ borderTop: '2px solid var(--border)' }}>
                <td style={{ paddingTop: 10, fontWeight: 700, color: 'var(--text)' }}>Total</td>
                {months.map((m, i) => (
                  <td key={m} style={{ paddingTop: 10, paddingLeft: 10, textAlign: 'right', fontWeight: 700, color: 'var(--text)' }}>
                    {fmtMoney(totals[i])}
                  </td>
                ))}
                <td style={{ paddingTop: 10, paddingLeft: 12, textAlign: 'right', fontWeight: 700, color: 'var(--primary)' }}>
                  {fmtMoney(totalAccumulated)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {catNames.length === 0 && (
        <div style={{ textAlign: 'center', padding: '48px 0', color: 'var(--textMuted)', fontSize: 15 }}>
          Sin gastos en el período seleccionado
        </div>
      )}
    </div>
  );
}
