import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Category } from '../../types';

interface Props {
  categories: Category[];
  onAddCategory: (name: string) => Promise<void>;
  onDeleteCategory: (id: number) => Promise<void>;
}

export default function Categories({ categories, onAddCategory, onDeleteCategory }: Props) {
  const [newName, setNewName] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    if (!name) { setError('El nombre no puede estar vacío'); return; }
    if (categories.some(c => c.name.toLowerCase() === name.toLowerCase())) {
      setError('Ya existe una categoría con ese nombre');
      return;
    }
    setAdding(true);
    setError('');
    try {
      await onAddCategory(name);
      setNewName('');
    } catch {
      setError('Error al agregar la categoría');
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async (id: number) => {
    await onDeleteCategory(id);
    setConfirmDelete(null);
  };

  const DEFAULT_CATS = [
    'Salidas','Comidas','Emergencias','Transporte','Servicios',
    'Entretenimiento','Salud','Ropa','Educación','Otros',
  ];

  return (
    <div className="space-y-6 max-w-lg mx-auto">
      <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Categorías</h2>

      {/* Add form */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">Agregar categoría</h3>
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            placeholder="Nombre de la categoría"
            value={newName}
            onChange={e => { setNewName(e.target.value); setError(''); }}
            className="flex-1 rounded-xl border border-slate-300 dark:border-slate-600 px-4 py-2.5 text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={adding}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-sm font-semibold rounded-xl transition-colors"
          >
            {adding ? '...' : '+ Agregar'}
          </button>
        </form>
        {error && <p className="mt-2 text-xs text-red-500">{error}</p>}
        <p className="mt-2 text-xs text-slate-400 dark:text-slate-500">
          Los gastos históricos de una categoría eliminada se conservan.
        </p>
      </div>

      {/* List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
          Categorías activas ({categories.length})
        </h3>
        {categories.length === 0 ? (
          <p className="text-center text-slate-400 dark:text-slate-500 py-6 text-sm">Sin categorías</p>
        ) : (
          <div className="space-y-1.5">
            {categories.map(cat => {
              const isDefault = DEFAULT_CATS.includes(cat.name);
              return (
                <div key={cat.id} className="flex items-center justify-between rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-slate-700/50 hover:bg-slate-100 dark:hover:bg-slate-700 transition group">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-slate-800 dark:text-slate-200">{cat.name}</span>
                    {isDefault && (
                      <span className="text-xs text-slate-400 dark:text-slate-500">(predeterminada)</span>
                    )}
                  </div>
                  {confirmDelete === cat.id ? (
                    <div className="flex gap-1">
                      <button onClick={() => handleDelete(cat.id!)} className="px-2.5 py-1 text-xs bg-red-600 text-white rounded-lg hover:bg-red-700 transition">
                        Eliminar
                      </button>
                      <button onClick={() => setConfirmDelete(null)} className="px-2.5 py-1 text-xs bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg transition">
                        Cancelar
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setConfirmDelete(cat.id!)}
                      className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition"
                      aria-label="Eliminar categoría"
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
