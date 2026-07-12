import { useState } from 'react';
import type { AlarmSettings, AlarmHistoryEntry } from '../../types';
import Badge from '../UI/Badge';
import { fmt } from '../../utils/formatters';

interface Props {
  settings: AlarmSettings;
  history: AlarmHistoryEntry[];
  onUpdateSettings: (s: AlarmSettings) => Promise<void>;
  onClearHistory: () => Promise<void>;
}

export default function Alarms({ settings, history, onUpdateSettings, onClearHistory }: Props) {
  const [local, setLocal] = useState<AlarmSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateSettings(local);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async () => {
    await onClearHistory();
    setConfirmClear(false);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold text-slate-800 dark:text-slate-100">Sistema de Alarmas</h2>

      {/* Config */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
        <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide mb-4">
          Configuración global
        </h3>

        <div className="space-y-4">
          {/* Enable */}
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Alarmas activas</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Verificar límites al registrar gastos</p>
            </div>
            <div
              onClick={() => setLocal(p => ({ ...p, enabled: !p.enabled }))}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${local.enabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${local.enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
          </label>

          {/* Sound */}
          <label className="flex items-center justify-between cursor-pointer">
            <div>
              <p className="text-sm font-medium text-slate-800 dark:text-slate-200">Sonido activado</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Reproducir beep al cruzar un umbral</p>
            </div>
            <div
              onClick={() => setLocal(p => ({ ...p, soundEnabled: !p.soundEnabled }))}
              className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${local.soundEnabled ? 'bg-indigo-600' : 'bg-slate-300 dark:bg-slate-600'}`}
            >
              <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${local.soundEnabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
            </div>
          </label>

          {/* Warning threshold */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Umbral de advertencia
              </label>
              <span className="text-sm font-bold text-amber-500">{local.warningThreshold}%</span>
            </div>
            <input
              type="range"
              min={10} max={100} step={5}
              value={local.warningThreshold}
              onChange={e => setLocal(p => ({ ...p, warningThreshold: Number(e.target.value) }))}
              className="w-full accent-amber-500"
            />
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Toast amarillo cuando el gasto supera este % del límite</p>
          </div>

          {/* Danger threshold */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-sm font-medium text-slate-800 dark:text-slate-200">
                Umbral de peligro
              </label>
              <span className="text-sm font-bold text-red-500">{local.dangerThreshold}%</span>
            </div>
            <input
              type="range"
              min={50} max={200} step={5}
              value={local.dangerThreshold}
              onChange={e => setLocal(p => ({ ...p, dangerThreshold: Number(e.target.value) }))}
              className="w-full accent-red-500"
            />
            <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">Toast rojo persistente cuando el gasto supera este % del límite</p>
          </div>

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white font-semibold py-2.5 rounded-xl transition-colors text-sm"
          >
            {saved ? '✅ Guardado' : saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </div>

      {/* History */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-5 border border-slate-200 dark:border-slate-700 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
            Historial de alarmas ({history.length}/50)
          </h3>
          {history.length > 0 && (
            confirmClear ? (
              <div className="flex gap-2">
                <button onClick={handleClear} className="text-xs px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition">Confirmar</button>
                <button onClick={() => setConfirmClear(false)} className="text-xs px-3 py-1 bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-300 rounded-lg transition">Cancelar</button>
              </div>
            ) : (
              <button onClick={() => setConfirmClear(true)} className="text-xs text-red-500 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300 transition">
                Limpiar historial
              </button>
            )
          )}
        </div>

        {history.length === 0 ? (
          <p className="text-center text-slate-400 dark:text-slate-500 py-8 text-sm">Sin alarmas registradas</p>
        ) : (
          <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
            {history.map((entry, i) => (
              <div key={entry.id ?? i} className="flex items-start gap-3 rounded-xl px-3 py-2.5 bg-slate-50 dark:bg-slate-700/50">
                <Badge variant={entry.type}>{entry.type === 'danger' ? '🔴 Peligro' : '🟡 Aviso'}</Badge>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-snug">{entry.message}</p>
                  <p className="text-xs text-slate-400 dark:text-slate-500 mt-0.5">{fmt.datetime(entry.createdAt)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
