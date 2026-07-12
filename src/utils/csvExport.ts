import type { Expense } from '../types';
import { fmt } from './formatters';

export function exportToCSV(expenses: Expense[], filename = 'gastos'): void {
  const BOM = '﻿';
  const header = 'Fecha,Categoría,Descripción,Monto,Notas\n';
  const rows = expenses.map(e => [
    fmt.date(e.date),
    `"${e.category}"`,
    `"${e.description.replace(/"/g, '""')}"`,
    e.amount.toFixed(2),
    `"${(e.notes ?? '').replace(/"/g, '""')}"`,
  ].join(',')).join('\n');

  const blob = new Blob([BOM + header + rows], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
