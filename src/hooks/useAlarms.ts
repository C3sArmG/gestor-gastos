import { useState, useEffect, useCallback } from 'react';
import type { AlarmSettings, AlarmHistoryEntry } from '../types';
import { alarms as api } from '../services/api';

const DEFAULT: AlarmSettings = {
  enabled: true,
  warningThreshold: 80,
  dangerThreshold: 100,
  soundEnabled: true,
  categoryThresholds: {},
};

export function useAlarms() {
  const [settings, setSettings] = useState<AlarmSettings>(DEFAULT);
  const [history, setHistory] = useState<AlarmHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const [s, h] = await Promise.all([api.getSettings(), api.getHistory()]);
      setSettings(s);
      setHistory(h);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const updateSettings = useCallback(async (s: AlarmSettings) => {
    await api.updateSettings(s);
    setSettings(s);
  }, []);

  const addHistoryEntry = useCallback(async (entry: Omit<AlarmHistoryEntry, 'id'>) => {
    await api.addHistory(entry);
    setHistory(prev => [entry as AlarmHistoryEntry, ...prev].slice(0, 50));
  }, []);

  const clearHistory = useCallback(async () => {
    await api.clearHistory();
    setHistory([]);
  }, []);

  const playBeep = useCallback((type: 'warning' | 'danger' = 'warning') => {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = type === 'danger' ? 660 : 880;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.6);
    } catch (_e) { /* AudioContext not available */ }
  }, []);

  return { settings, history, loading, updateSettings, addHistoryEntry, clearHistory, playBeep, reload: load };
}
