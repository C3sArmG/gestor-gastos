import { useMemo } from 'react';
import type { CSSProperties } from 'react';
import type { Expense, Category } from '../../types';

interface Props {
  expenses: Expense[];
  monthExpenses: Expense[];
  selectedMonth: string;
  categories: Category[];
  totalBudget: number;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  isCurrentMonth: boolean;
}

const MONTH_NAMES = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];

function fmt(n: number) {
  return 'S/ ' + Number(n || 0).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function buildSmoothPath(pts: {x:number,y:number}[]): string {
  if (pts.length === 0) return '';
  if (pts.length === 1) return `M ${pts[0].x},${pts[0].y}`;
  let d = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x},${cp1y} ${cp2x},${cp2y} ${p2.x},${p2.y}`;
  }
  return d;
}

export default function Dashboard({ monthExpenses, selectedMonth, categories, totalBudget, onPrevMonth, onNextMonth, isCurrentMonth }: Props) {
  const [year, month] = selectedMonth.split('-').map(Number);
  const rawMonth = MONTH_NAMES[month - 1];
  const monthLabel = `${rawMonth.charAt(0).toUpperCase()}${rawMonth.slice(1)} ${year}`;

  const totalSpent = useMemo(() => monthExpenses.reduce((s, e) => s + e.amount, 0), [monthExpenses]);
  const available = totalBudget - totalSpent;

  // Category totals for the month
  const catTotals = useMemo(() => {
    const map: Record<string, number> = {};
    monthExpenses.forEach(e => { map[e.category] = (map[e.category] ?? 0) + e.amount; });
    return Object.entries(map)
      .filter(([, v]) => v > 0)
      .map(([name, total]) => ({
        name,
        total,
        color: categories.find(c => c.name === name)?.color ?? '#9CA394',
      }))
      .sort((a, b) => b.total - a.total);
  }, [monthExpenses, categories]);

  const topCategory = catTotals[0] ?? null;

  // Donut chart
  const circumference = 2 * Math.PI * 70;
  const GAP = 1.5;
  const donutSegments = useMemo(() => {
    let cum = 0;
    return catTotals.map(c => {
      const pct = totalSpent > 0 ? c.total / totalSpent : 0;
      const arcLen = Math.max(0, pct * circumference - GAP);
      const dasharray = `${arcLen} ${circumference - arcLen}`;
      const dashoffset = `-${cum * circumference}`;
      cum += pct;
      return { ...c, dasharray, dashoffset, pct: Math.round(pct * 100) };
    });
  }, [catTotals, totalSpent, circumference]);

  // Daily trend chart
  const trendData = useMemo(() => {
    const daysInMonth = new Date(year, month, 0).getDate();
    const daily: number[] = Array(daysInMonth).fill(0);
    monthExpenses.forEach(e => {
      const d = parseInt(e.date.split('-')[2]) - 1;
      if (d >= 0 && d < daysInMonth) daily[d] += e.amount;
    });
    const maxVal = Math.max(...daily, 1);

    const padL = 44, padT = 34, plotW = 520, plotH = 150;
    const baselineY = padT + plotH;
    const N = daysInMonth;

    const pts = daily.map((v, i) => ({
      x: padL + (N > 1 ? (i / (N - 1)) * plotW : 0),
      y: baselineY - (v / maxVal) * plotH,
      v, day: i + 1,
      dotOpacity: v > 0 ? 1 : 0.35,
    }));

    const path = buildSmoothPath(pts.map(p => ({ x: p.x, y: p.y })));
    const areaPath = pts.length > 1
      ? `${path} L ${pts[pts.length - 1].x},${baselineY} L ${pts[0].x},${baselineY} Z`
      : '';

    const gridLines = [0, 0.25, 0.5, 0.75, 1].map(f => ({
      y: baselineY - f * plotH,
      label: fmt(maxVal * f),
    }));

    const xTicks = pts.filter((_, i) => i === 0 || i === N - 1 || (i + 1) % 5 === 0);

    const withVal = pts.filter(p => p.v > 0);
    const peak = withVal.length ? withVal.reduce((a, b) => b.v > a.v ? b : a) : null;

    return { pts, path, areaPath, gridLines, xTicks, peak, baselineY };
  }, [monthExpenses, year, month]);

  const cardStyle: CSSProperties = {
    background: 'var(--panel)', borderRadius: 14, padding: 'var(--card-pad)', boxShadow: 'var(--shadow)',
    display: 'flex', flexDirection: 'column', justifyContent: 'center',
  };
  const panelStyle: CSSProperties = {
    background: 'var(--panel)', borderRadius: 14, padding: 'var(--panel-pad)', boxShadow: 'var(--shadow)',
  };
  const navBtnStyle: CSSProperties = {
    width: 32, height: 32, borderRadius: 8,
    border: '1px solid var(--border)', background: 'var(--panel)',
    color: 'var(--text)', cursor: 'pointer', fontSize: 16,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  };

  return (
    <div>
      {/* Month navigator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 16, marginBottom: 28 }}>
        <button onClick={onPrevMonth} style={navBtnStyle}>‹</button>
        <div style={{ fontSize: 'var(--month-fs)', fontWeight: 700, minWidth: 'var(--month-minw)', textAlign: 'center', color: 'var(--text)' }}>
          {monthLabel}
        </div>
        <button onClick={onNextMonth} disabled={isCurrentMonth} style={{ ...navBtnStyle, opacity: isCurrentMonth ? 0.4 : 1 }}>›</button>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'var(--grid-4)', gap: 'var(--stat-gap)', marginBottom: 24 }}>
        {[
          { label: 'GASTO DEL MES',  value: fmt(totalSpent),        sub: 'Este mes',       valueColor: 'var(--text)' },
          { label: 'PRESUPUESTO',    value: fmt(totalBudget),        sub: 'Presupuesto mensual', valueColor: 'var(--text)' },
          { label: 'DISPONIBLE',     value: fmt(Math.abs(available)), sub: available < 0 ? 'Excedido' : 'Restante', valueColor: 'var(--primary)' },
          { label: 'MAYOR GASTO',    value: topCategory ? `${categories.find(c => c.name === topCategory.name)?.emoji ?? ''} ${topCategory.name}`.trim() : 'Sin datos', sub: 'Categoría top', valueColor: topCategory?.color ?? 'var(--textMuted)', small: true },
        ].map(card => (
          <div key={card.label} style={cardStyle}>
            <div style={{ fontSize: 11, letterSpacing: '0.06em', color: 'var(--textMuted)', fontWeight: 600 }}>{card.label}</div>
            <div style={{ fontSize: card.small ? 'var(--dash-stat-fs-sm)' : 'var(--dash-stat-fs)', fontWeight: 700, marginTop: 8, color: card.valueColor, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{card.value}</div>
            <div style={{ fontSize: 12, color: 'var(--textMuted)', marginTop: 4 }}>{card.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'var(--grid-chart)', gap: 'var(--chart-gap)' }}>
        {/* Donut */}
        <div style={panelStyle}>
          <div style={{ fontSize: 12, letterSpacing: '0.06em', color: 'var(--textMuted)', fontWeight: 600, marginBottom: 20 }}>
            DISTRIBUCIÓN POR CATEGORÍA
          </div>
          {catTotals.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: 20, flexWrap: 'nowrap' }}>
              <div style={{ position: 'relative', width: 'var(--donut-size)', height: 'var(--donut-size)', flexShrink: 0 }}>
                <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%' }}>
                  <g transform="rotate(-90 100 100)">
                    {donutSegments.map((seg, i) => (
                      <circle key={i} cx="100" cy="100" r="70" fill="none"
                        stroke={seg.color} strokeWidth="26"
                        strokeDasharray={seg.dasharray}
                        strokeDashoffset={seg.dashoffset}
                      />
                    ))}
                  </g>
                </svg>
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <div style={{ fontSize: 'var(--donut-label-fs)', color: 'var(--textMuted)', fontWeight: 600 }}>TOTAL</div>
                  <div style={{ fontSize: 'var(--donut-total-fs)', fontWeight: 700, color: 'var(--text)' }}>{fmt(totalSpent)}</div>
                </div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1, minWidth: 0 }}>
                {donutSegments.map((seg, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
                    <div style={{ flex: 1, color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{categories.find(c => c.name === seg.name)?.emoji ? `${categories.find(c => c.name === seg.name)!.emoji} ` : ''}{seg.name}</div>
                    <div style={{ color: 'var(--textMuted)', flexShrink: 0 }}>{seg.pct}%</div>
                    <div style={{ fontWeight: 600, flexShrink: 0, minWidth: 70, textAlign: 'right', color: 'var(--text)' }}>{fmt(seg.total)}</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div style={{ padding: '40px 0', textAlign: 'center', color: 'var(--textMuted)', fontSize: 14 }}>
              Sin gastos registrados este mes
            </div>
          )}
        </div>

        {/* Trend line */}
        <div style={{ ...panelStyle, animation: 'fadeInUp 0.4s ease' }}>
          <div style={{ fontSize: 12, letterSpacing: '0.06em', color: 'var(--textMuted)', fontWeight: 600, marginBottom: 20 }}>
            TENDENCIA DIARIA
          </div>
          <svg viewBox="0 0 580 208" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
            <defs>
              <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.28" />
                <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
              </linearGradient>
            </defs>
            {trendData.gridLines.map((g, i) => (
              <g key={i}>
                <line x1="44" x2="564" y1={g.y} y2={g.y} stroke="var(--border)" strokeWidth="1" />
                <text className="trend-ytick" x="0" y={g.y} fontSize="11" fill="var(--textMuted)" dy="4">{g.label}</text>
              </g>
            ))}
            {trendData.areaPath && <path d={trendData.areaPath} fill="url(#trendGrad)" stroke="none" />}
            {trendData.path && <path d={trendData.path} fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />}
            {trendData.pts.map((p, i) => (
              <circle key={i} cx={p.x} cy={p.y} r="2.5" fill="var(--primary)" opacity={p.dotOpacity}>
                <title>Día {p.day}: {fmt(p.v)}</title>
              </circle>
            ))}
            {trendData.peak && (
              <>
                <circle cx={trendData.peak.x} cy={trendData.peak.y} r="4" fill="var(--primary)"
                  style={{ animation: 'pulseDot 2s ease-in-out infinite' }}>
                  <title>Día {trendData.peak.day}: {fmt(trendData.peak.v)}</title>
                </circle>
                <text className="trend-peak-label" x={trendData.peak.x} y={Math.max(12, trendData.peak.y - 14)} fontSize="12" fontWeight="700" fill="var(--primary)" textAnchor="middle">
                  {fmt(trendData.peak.v)}
                </text>
              </>
            )}
            {trendData.xTicks.map((p, i) => (
              <text className="trend-xtick" key={i} x={p.x} y="202" fontSize="11" fill="var(--textMuted)" textAnchor="middle">{p.day}</text>
            ))}
          </svg>
        </div>
      </div>
    </div>
  );
}
