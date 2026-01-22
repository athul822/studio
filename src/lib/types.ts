export type Activity = {
  id: string;
  user_id: string;
  name: string;
  category: string;
  type: 'boolean' | 'time_minutes' | 'progress_percent' | 'number';
  unit?: string;
  icon: string;
  color: string;
  sort_order: number;
  is_active: boolean;
  show_on_dashboard: boolean;
  created_at: string;
  updated_at: string;
};

export type DailyLog = {
  id: string;
  user_id: string;
  date: string;
  reflection?: string;
  mood?: number;
  energy?: number;
  created_at: string;
  updated_at: string;
  items: DailyLogItem[];
};

export type DailyLogItem = {
  id: string;
  user_id: string;
  daily_log_id: string;
  activity_id: string;
  status: 'skipped' | 'done';
  duration_minutes?: number;
  value?: number;
  note?: string;
  metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
};

export type Book = {
  id: string;
  user_id: string;
  title: string;
  author?: string;
  total_pages: number;
  current_page: number;
  status: 'reading' | 'finished' | 'want_to_read';
  finished_at?: string;
  created_at: string;
  updated_at: string;
};

export type Goal = {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  target_value: number;
  current_value: number;
  status: 'active' | 'paused' | 'done' | 'archived';
  connection_type: 'manual' | 'activity' | 'book_count' | 'book_pages';
  connection_id?: string;
  connection_metric?: 'count' | 'sum_value' | 'sum_duration';
  created_at: string;
  updated_at: string;
};

export type GoalLink = {
  id: string;
  user_id: string;
  goal_id: string;
  activity_id: string;
  weight: number;
};

export type GoalProgressEvent = {
  id: string;
  user_id: string;
  goal_id: string;
  date: string;
  delta: number;
  daily_log_item_id?: string;
  note?: string;
  created_at: string;
};

export type User = {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl?: string | null;
};

// Money Tracker Types
export type MoneySource = {
  id: string;
  user_id: string;
  name: string;
  source_type: 'bank_account' | 'wallet' | 'investment' | 'fd' | 'credit_card' | 'custom';
  current_balance: number;
  currency: string;
  icon?: string;
  color?: string;
  display_order: number;
  metadata: Record<string, any>;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type TransactionType = 'income' | 'expense' | 'transfer';

export type Transaction = {
  id: string;
  user_id: string;
  type: TransactionType;
  category: string;
  description?: string;
  amount: number;
  source_id?: string;
  destination_id?: string;
  transaction_date: string;
  tags?: string[];
  recurring_payment_id?: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
};

export type RecurringPaymentFrequency = 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';

export type RecurringPayment = {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  amount: number;
  category?: string;
  source_id?: string;
  frequency: RecurringPaymentFrequency;
  start_date: string;
  end_date?: string;
  next_due_date: string;
  auto_execute: boolean;
  status: 'active' | 'paused' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
};

export type DebtType = 'owed_to_me' | 'owed_by_me' | 'loan';

export type Debt = {
  id: string;
  user_id: string;
  name: string;
  type: DebtType;
  description?: string;
  principal_amount: number;
  current_balance: number;
  interest_rate: number;
  interest_type: 'simple' | 'compound' | 'none';
  start_date: string;
  due_date?: string;
  status: 'active' | 'settled' | 'overdue';
  related_source_id?: string;
  created_at: string;
  updated_at: string;
};

export type Budget = {
  id: string;
  user_id: string;
  category: string;
  amount: number;
  month_year: string;
  alert_threshold: number;
  created_at: string;
  updated_at: string;
};

export type SavingsGoal = {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  target_date?: string;
  color?: string;
  icon?: string;
  status: 'active' | 'completed' | 'archived';
  created_at: string;
  updated_at: string;
};
