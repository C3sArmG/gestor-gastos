export const fmt = {
  money: (n: number) =>
    new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n),

  date: (dateStr: string) =>
    new Date(dateStr + 'T00:00:00').toLocaleDateString('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
    }),

  monthLabel: (yearMonth: string) =>
    new Date(yearMonth + '-01').toLocaleDateString('es-PE', { month: 'long', year: 'numeric' }),

  datetime: (iso: string) =>
    new Date(iso).toLocaleString('es-PE', {
      day: '2-digit', month: '2-digit', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    }),

  percent: (n: number) => `${Math.round(n)}%`,
};

export function currentYearMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function lastNMonths(n: number): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return months;
}
