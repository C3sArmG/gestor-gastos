import { useState, useEffect, useCallback, useMemo } from 'react';
import type { Limit } from '../types';
import { limits as api } from '../services/api';

const DEFAULT_BUDGET = 1500;

export function useLimits() {
  const [limitList, setLimitList] = useState<Limit[]>([]);
  const [totalBudget, setTotalBudgetState] = useState<number>(DEFAULT_BUDGET);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [list, budgetConfig] = await Promise.all([api.getAll(), api.getBudget()]);
      setLimitList(list.map(l => ({ ...l, weightPercent: Number(l.weightPercent) })));
      setTotalBudgetState(Number(budgetConfig.totalAmount));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const weights = useMemo<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    limitList.forEach(l => { map[l.category] = l.weightPercent; });
    return map;
  }, [limitList]);

  const totalWeightAssigned = useMemo(
    () => limitList.reduce((s, l) => s + l.weightPercent, 0),
    [limitList]
  );

  const getLimitForCategory = useCallback((category: string): number => {
    return totalBudget * ((weights[category] ?? 0) / 100);
  }, [totalBudget, weights]);

  const setLimit = useCallback(async (category: string, weightPercent: number) => {
    await api.set(category, weightPercent);
    setLimitList(prev => {
      const idx = prev.findIndex(l => l.category === category);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], weightPercent };
        return next;
      }
      return [...prev, { category, weightPercent }];
    });
  }, []);

  const setTotalBudget = useCallback(async (amount: number) => {
    await api.setBudget(amount);
    setTotalBudgetState(amount);
  }, []);

  return {
    limits: limitList,
    loading,
    totalBudget,
    weights,
    totalWeightAssigned,
    getLimitForCategory,
    setLimit,
    setTotalBudget,
    reload: load,
  };
}
