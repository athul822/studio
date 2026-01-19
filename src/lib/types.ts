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
