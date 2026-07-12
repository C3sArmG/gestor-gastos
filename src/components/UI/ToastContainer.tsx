import { useEffect, useState } from 'react';
import type { Toast } from '../../types';

interface Props {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    requestAnimationFrame(() => setVisible(true));
  }, []);

  const styles = {
    warning: 'bg-amber-50 border-amber-400 text-amber-800 dark:bg-amber-900/80 dark:border-amber-500 dark:text-amber-200',
    danger:  'bg-red-50 border-red-400 text-red-800 dark:bg-red-900/80 dark:border-red-500 dark:text-red-200',
    success: 'bg-emerald-50 border-emerald-400 text-emerald-800 dark:bg-emerald-900/80 dark:border-emerald-500 dark:text-emerald-200',
    info:    'bg-indigo-50 border-indigo-400 text-indigo-800 dark:bg-indigo-900/80 dark:border-indigo-500 dark:text-indigo-200',
  };

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg max-w-sm w-full transition-all duration-300 ${styles[toast.type]} ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
    >
      <p className="text-sm flex-1 leading-snug">{toast.message}</p>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 text-current opacity-60 hover:opacity-100 transition text-lg leading-none mt-0.5"
        aria-label="Cerrar"
      >
        ×
      </button>
    </div>
  );
}

export default function ToastContainer({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;
  return (
    <div className="fixed bottom-6 right-4 z-50 flex flex-col gap-2 items-end pointer-events-none">
      {toasts.map(t => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}
