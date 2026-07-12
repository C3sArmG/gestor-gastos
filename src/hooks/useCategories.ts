import { useState, useEffect, useCallback } from 'react';
import type { Category } from '../types';
import { categories as api } from '../services/api';

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const all = await api.getAll();
      setCategories(all.sort((a, b) => a.name.localeCompare(b.name, 'es')));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const addCategory = useCallback(async (name: string, color: string, emoji?: string) => {
    const created = await api.add(name, color, emoji);
    setCategories(prev => [...prev, created].sort((a, b) => a.name.localeCompare(b.name, 'es')));
  }, []);

  const deleteCategory = useCallback(async (id: number) => {
    let snapshot: Category[] = [];
    setCategories(list => { snapshot = list; return list.filter(c => c.id !== id); });
    try {
      await api.delete(id);
    } catch {
      setCategories(snapshot);
      throw new Error('Error al eliminar la categoría');
    }
  }, []);

  return { categories, loading, addCategory, deleteCategory, reload: load };
}
