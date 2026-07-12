import { useState, useCallback } from 'react';
import type { CSSProperties } from 'react';
import { useTheme } from './hooks/useTheme';
import { useAuth } from './hooks/useAuth';
import { useExpenses } from './hooks/useExpenses';
import { useCategories } from './hooks/useCategories';
import { useLimits } from './hooks/useLimits';
import { useAlarms } from './hooks/useAlarms';
import { THEME_LIGHT, THEME_DARK } from './utils/theme';
import { currentYearMonth } from './utils/formatters';
import { checkCategoryAlarms } from './utils/alarmCheck';
import Header from './components/Layout/Header';
import TabNav from './components/Layout/TabNav';
import type { TabId } from './components/Layout/TabNav';
import ToastContainer from './components/UI/ToastContainer';
import Dashboard from './components/Dashboard/Dashboard';
import ExpenseForm from './components/ExpenseForm/ExpenseForm';
import Comparison from './components/Comparison/Comparison';
import History from './components/History/History';
import SettingsModal from './components/Settings/SettingsModal';
import AuthScreen from './components/Auth/AuthScreen';
import type { Toast, Expense } from './types';

export default function App() {
  const { isDark, toggle: toggleTheme } = useTheme();
  const { user, loading: authLoading, login, register, logout } = useAuth();
  const [tab, setTab] = useState<TabId>('dashboard');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [compareRange, setCompareRange] = useState<3 | 6 | 12>(3);
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Month navigation
  const [selectedMonth, setSelectedMonth] = useState<string>(currentYearMonth());
  const prevMonth = useCallback(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 2, 1);
    setSelectedMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }, [selectedMonth]);
  const nextMonth = useCallback(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const next = new Date(y, m, 1);
    const nextStr = `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}`;
    if (nextStr <= currentYearMonth()) setSelectedMonth(nextStr);
  }, [selectedMonth]);

  // Data hooks
  const { expenses, loading: expLoading, addExpense, deleteExpense, getExpensesByMonth } = useExpenses();
  const { categories, loading: catLoading, addCategory, deleteCategory } = useCategories();
  const { loading: limLoading, getLimitForCategory, setLimit, totalBudget, setTotalBudget, weights, totalWeightAssigned } = useLimits();
  const { settings: alarmSettings, history: alarmHistory, loading: alarmLoading, updateSettings, addHistoryEntry, clearHistory, playBeep } = useAlarms();

  // Toast helpers
  const showToast = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts(prev => [...prev, { ...toast, id }]);
    if (!toast.persistent) {
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), toast.type === 'success' ? 3000 : 8000);
    }
  }, []);
  const dismissToast = useCallback((id: string) => setToasts(prev => prev.filter(t => t.id !== id)), []);

  const handleAddExpense = useCallback(async (expense: Omit<Expense, 'id' | 'createdAt'>) => {
    await addExpense(expense);
    showToast({ type: 'success', message: `Gasto de S/ ${expense.amount.toFixed(2)} registrado en ${expense.category}` });
    if (alarmSettings.enabled) {
      const month = currentYearMonth();
      const monthExpenses = [
        ...getExpensesByMonth(month),
        { ...expense, id: -1, createdAt: new Date().toISOString() },
      ];
      const result = checkCategoryAlarms(expense.category, monthExpenses, getLimitForCategory(expense.category), alarmSettings);
      if (result.type) {
        showToast({ type: result.type, message: result.message, category: expense.category, persistent: result.type === 'danger' });
        if (alarmSettings.soundEnabled) playBeep(result.type);
        await addHistoryEntry({ category: expense.category, type: result.type, message: result.message, percentage: result.percentage, createdAt: new Date().toISOString() });
      }
    }
  }, [addExpense, alarmSettings, getExpensesByMonth, getLimitForCategory, showToast, playBeep, addHistoryEntry]);

  // Theme CSS variables applied to root div
  const theme = isDark ? THEME_DARK : THEME_LIGHT;
  const cssVars = {
    '--bg': theme.bg,
    '--panel': theme.panel,
    '--panelAlt': theme.panelAlt,
    '--border': theme.border,
    '--text': theme.text,
    '--textMuted': theme.textMuted,
    '--primary': theme.primary,
    '--primaryLight': theme.primaryLight,
    '--shadow': theme.shadow,
  } as CSSProperties;

  // Auth gate
  if (authLoading) {
    return (
      <div style={{ ...cssVars, background: 'var(--bg)', minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif' }}>
        <div style={{ width: 36, height: 36, border: '3px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite' }} />
      </div>
    );
  }
  if (!user) {
    return (
      <div style={{ ...cssVars }}>
        <AuthScreen onLogin={login} onRegister={register} />
      </div>
    );
  }

  const loading = expLoading || catLoading || limLoading || alarmLoading;
  if (loading) {
    return (
      <div style={{ ...cssVars, background: 'var(--bg)', color: 'var(--text)', minHeight: '100dvh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 36, height: 36, border: '3px solid var(--primary)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.8s linear infinite', margin: '0 auto 16px' }} />
          <p style={{ color: 'var(--textMuted)', fontSize: 14 }}>Cargando tus datos...</p>
        </div>
      </div>
    );
  }

  const monthExpenses = getExpensesByMonth(selectedMonth);

  return (
    <div style={{ ...cssVars, background: 'var(--bg)', color: 'var(--text)', minHeight: '100dvh', fontFamily: '-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif', transition: 'background 0.3s ease, color 0.3s ease' }}>
      <div style={{ maxWidth: 'var(--app-max-w)', margin: '0 auto', width: '100%' }}>
        <Header isDark={isDark} onToggleTheme={toggleTheme} onOpenSettings={() => setSettingsOpen(true)} userName={user.name ?? user.email} onLogout={logout} />
        <TabNav activeTab={tab} onTabChange={setTab} />

        <div style={{ padding: 'var(--content-pt) var(--app-px) 80px var(--app-px)' }}>
          {tab === 'dashboard' && (
            <Dashboard
              expenses={expenses}
              monthExpenses={monthExpenses}
              selectedMonth={selectedMonth}
              categories={categories}
              totalBudget={totalBudget}
              onPrevMonth={prevMonth}
              onNextMonth={nextMonth}
              isCurrentMonth={selectedMonth === currentYearMonth()}
            />
          )}
          {tab === 'agregar' && (
            <ExpenseForm categories={categories} onSubmit={handleAddExpense} />
          )}
          {tab === 'comparacion' && (
            <Comparison
              expenses={expenses}
              categories={categories}
              selectedMonth={selectedMonth}
              compareRange={compareRange}
              onCompareRangeChange={setCompareRange}
            />
          )}
          {tab === 'historial' && (
            <History
              expenses={expenses}
              categories={categories}
              selectedMonth={selectedMonth}
              onDeleteExpense={deleteExpense}
            />
          )}
        </div>
      </div>

      {settingsOpen && (
        <SettingsModal
          categories={categories}
          expenses={monthExpenses}
          getLimitForCategory={getLimitForCategory}
          setLimit={setLimit}
          totalBudget={totalBudget}
          setTotalBudget={setTotalBudget}
          weights={weights}
          totalWeightAssigned={totalWeightAssigned}
          alarmSettings={alarmSettings}
          alarmHistory={alarmHistory}
          onUpdateAlarmSettings={updateSettings}
          onClearAlarmHistory={clearHistory}
          onAddCategory={addCategory}
          onDeleteCategory={deleteCategory}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
