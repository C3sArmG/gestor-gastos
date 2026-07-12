import type { Expense, Category, Limit, BudgetConfig, AlarmSettings, AlarmHistoryEntry } from '../types';

const BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? 'http://localhost:3001';

function getToken(): string | null {
  return localStorage.getItem('gg_token');
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = getToken();
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const data: unknown = await res.json().catch(() => ({ error: res.statusText }));

  if (res.status === 401) {
    const isAuthEndpoint = path.startsWith('/api/auth/login') || path.startsWith('/api/auth/register');
    if (!isAuthEndpoint) {
      localStorage.removeItem('gg_token');
      window.dispatchEvent(new Event('auth:logout'));
      throw new Error('Sesión expirada. Por favor inicia sesión de nuevo.');
    }
    throw new Error((data as { error?: string }).error ?? 'Email o contraseña incorrectos');
  }

  if (!res.ok) throw new Error((data as { error?: string }).error ?? 'Error del servidor');
  return data as T;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────
export interface User { id: number; email: string; name: string | null; }
interface AuthResponse { token: string; user: User; }

export const auth = {
  register: (email: string, password: string, name?: string) =>
    request<AuthResponse>('POST', '/api/auth/register', { email, password, name }),
  login: (email: string, password: string) =>
    request<AuthResponse>('POST', '/api/auth/login', { email, password }),
  me: () => request<{ user: User }>('GET', '/api/auth/me'),
};

// ─── Expenses ─────────────────────────────────────────────────────────────────
export const expenses = {
  getAll: () => request<Expense[]>('GET', '/api/expenses'),
  add: (e: Omit<Expense, 'id' | 'createdAt'>) => request<Expense>('POST', '/api/expenses', e),
  delete: (id: number) => request<{ ok: boolean }>('DELETE', `/api/expenses/${id}`),
};

// ─── Categories ───────────────────────────────────────────────────────────────
export const categories = {
  getAll: () => request<Category[]>('GET', '/api/categories'),
  add: (name: string, color: string, emoji?: string) =>
    request<Category>('POST', '/api/categories', { name, color, emoji }),
  delete: (id: number) => request<{ ok: boolean }>('DELETE', `/api/categories/${id}`),
};

// ─── Limits ───────────────────────────────────────────────────────────────────
export const limits = {
  getAll: () => request<Limit[]>('GET', '/api/limits'),
  set: (category: string, weightPercent: number) =>
    request<{ category: string; weightPercent: number }>('PUT', `/api/limits/${encodeURIComponent(category)}`, { weightPercent }),
  getBudget: () => request<BudgetConfig>('GET', '/api/limits/budget'),
  setBudget: (totalAmount: number) => request<BudgetConfig>('PUT', '/api/limits/budget', { totalAmount }),
};

// ─── Alarms ───────────────────────────────────────────────────────────────────
export const alarms = {
  getSettings: () => request<AlarmSettings>('GET', '/api/alarms/settings'),
  updateSettings: (s: AlarmSettings) => request<{ ok: boolean }>('PUT', '/api/alarms/settings', s),
  getHistory: () => request<AlarmHistoryEntry[]>('GET', '/api/alarms/history'),
  addHistory: (entry: Omit<AlarmHistoryEntry, 'id'>) => request<{ id: number }>('POST', '/api/alarms/history', entry),
  clearHistory: () => request<{ ok: boolean }>('DELETE', '/api/alarms/history'),
};
