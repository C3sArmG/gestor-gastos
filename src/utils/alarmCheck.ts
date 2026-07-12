import type { Expense, AlarmSettings, AlarmCheckResult } from '../types';

export function checkCategoryAlarms(
  category: string,
  monthExpenses: Expense[],
  limit: number,
  settings: AlarmSettings,
): AlarmCheckResult {
  if (!settings.enabled || limit <= 0) return { type: null, message: '', percentage: 0 };

  const total = monthExpenses
    .filter(e => e.category === category)
    .reduce((sum, e) => sum + e.amount, 0);

  const pct = (total / limit) * 100;
  const fmt = (n: number) => `S/ ${n.toFixed(2)}`;
  // Use per-category threshold if set, otherwise use global
  const warnPct = settings.categoryThresholds[category] ?? settings.warningThreshold;

  if (pct >= settings.dangerThreshold) {
    const exceeded = total - limit;
    return {
      type: 'danger',
      message: `🚨 Límite superado en "${category}": ${fmt(total)} / ${fmt(limit)} (${pct.toFixed(0)}%). Excede por ${fmt(exceeded)}.`,
      percentage: pct,
    };
  }

  if (pct >= warnPct) {
    return {
      type: 'warning',
      message: `⚠️ Advertencia en "${category}": ${fmt(total)} / ${fmt(limit)} (${pct.toFixed(0)}%). Cerca del límite.`,
      percentage: pct,
    };
  }

  return { type: null, message: '', percentage: pct };
}
