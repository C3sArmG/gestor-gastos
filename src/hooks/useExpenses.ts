import { useState, useEffect, useCallback } from 'react';
import type { Expense } from '../types';
import { expenses as api } from '../services/api';

export function useExpenses() {
  const [expenseList, setExpenseList] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const raw = await api.getAll();
      setExpenseList(raw.map(e => ({ ...e, amount: Number(e.amount) })));
    } catch (e) {
      setError('Error al cargar los gastos');
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addExpense = useCallback(async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    try {
      const created = await api.add(expense);
      setExpenseList(prev => [{ ...created, amount: Number(created.amount) }, ...prev]);
    } catch (e) {
      setError('Error al guardar el gasto');
      throw e;
    }
  }, []);

  const deleteExpense = useCallback(async (id: number) => {
    let snapshot: Expense[] = [];
    setExpenseList(list => { snapshot = list; return list.filter(e => e.id !== id); });
    try {
      await api.delete(id);
    } catch (e) {
      setExpenseList(snapshot);
      setError('Error al eliminar el gasto');
      throw e;
    }
  }, []);

  const getExpensesByMonth = useCallback((yearMonth: string): Expense[] => {
    return expenseList.filter(e => e.date.startsWith(yearMonth));
  }, [expenseList]);

  return { expenses: expenseList, loading, error, addExpense, deleteExpense, getExpensesByMonth, reload: load };
}
