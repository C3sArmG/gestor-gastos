export interface Expense {
  id?: number;
  category: string;
  description: string;
  amount: number;
  date: string;
  notes?: string;
  paymentMethod?: string;
  createdAt: string;
}

export interface Category {
  id?: number;
  name: string;
  color: string;
  emoji?: string;
  createdAt: string;
}

export interface Limit {
  id?: number;
  category: string;
  weightPercent: number;
}

export interface BudgetConfig {
  totalAmount: number;
}

export interface AlarmSettings {
  enabled: boolean;
  warningThreshold: number;
  dangerThreshold: number;
  soundEnabled: boolean;
  categoryThresholds: Record<string, number>;
}

export interface AlarmHistoryEntry {
  id?: number;
  category: string;
  type: 'warning' | 'danger';
  message: string;
  percentage: number;
  createdAt: string;
}

export interface Toast {
  id: string;
  type: 'warning' | 'danger' | 'success' | 'info';
  message: string;
  category?: string;
  persistent?: boolean;
}

export interface AlarmCheckResult {
  type: 'warning' | 'danger' | null;
  message: string;
  percentage: number;
}
