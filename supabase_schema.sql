-- Create activities table
CREATE TABLE IF NOT EXISTS activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('boolean', 'time_minutes', 'progress_percent', 'number')),
  unit TEXT,
  icon TEXT NOT NULL,
  color TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT true,
  show_on_dashboard BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Set up Row Level Security
ALTER TABLE activities ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own activities" ON activities;
    CREATE POLICY "Users can view their own activities" ON activities FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert their own activities" ON activities;
    CREATE POLICY "Users can insert their own activities" ON activities FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update their own activities" ON activities;
    CREATE POLICY "Users can update their own activities" ON activities FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can delete their own activities" ON activities;
    CREATE POLICY "Users can delete their own activities" ON activities FOR DELETE USING (auth.uid() = user_id);
END $$;

-- Create daily_logs table
CREATE TABLE IF NOT EXISTS daily_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  reflection TEXT,
  mood INTEGER CHECK (mood >= 1 AND mood <= 5),
  energy INTEGER CHECK (energy >= 1 AND energy <= 5),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, date)
);

-- Set up Row Level Security for daily_logs
ALTER TABLE daily_logs ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own daily logs" ON daily_logs;
    CREATE POLICY "Users can view their own daily logs" ON daily_logs FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert their own daily logs" ON daily_logs;
    CREATE POLICY "Users can insert their own daily logs" ON daily_logs FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update their own daily logs" ON daily_logs;
    CREATE POLICY "Users can update their own daily logs" ON daily_logs FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can delete their own daily logs" ON daily_logs;
    CREATE POLICY "Users can delete their own daily logs" ON daily_logs FOR DELETE USING (auth.uid() = user_id);
END $$;

-- Create daily_log_items table
CREATE TABLE IF NOT EXISTS daily_log_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  daily_log_id UUID NOT NULL REFERENCES daily_logs(id) ON DELETE CASCADE,
  activity_id UUID NOT NULL REFERENCES activities(id) ON DELETE CASCADE,
  status TEXT NOT NULL CHECK (status IN ('done', 'skipped')),
  duration_minutes INTEGER,
  value NUMERIC,
  note TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Set up Row Level Security for daily_log_items
ALTER TABLE daily_log_items ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own daily log items" ON daily_log_items;
    CREATE POLICY "Users can view their own daily log items" ON daily_log_items FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert their own daily log items" ON daily_log_items;
    CREATE POLICY "Users can insert their own daily log items" ON daily_log_items FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update their own daily log items" ON daily_log_items;
    CREATE POLICY "Users can update their own daily log items" ON daily_log_items FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can delete their own daily log items" ON daily_log_items;
    CREATE POLICY "Users can delete their own daily log items" ON daily_log_items FOR DELETE USING (auth.uid() = user_id);
END $$;

-- Create books table
CREATE TABLE IF NOT EXISTS books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  author TEXT,
  total_pages INTEGER NOT NULL,
  current_page INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('reading', 'finished', 'want_to_read')) DEFAULT 'reading',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Set up Row Level Security for books
ALTER TABLE books ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own books" ON books;
    CREATE POLICY "Users can view their own books" ON books FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert their own books" ON books;
    CREATE POLICY "Users can insert their own books" ON books FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update their own books" ON books;
    CREATE POLICY "Users can update their own books" ON books FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can delete their own books" ON books;
    CREATE POLICY "Users can delete their own books" ON books FOR DELETE USING (auth.uid() = user_id);
END $$;

-- Create goals table
CREATE TABLE IF NOT EXISTS goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  target_value NUMERIC NOT NULL,
  current_value NUMERIC NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'done', 'archived')) DEFAULT 'active',
  connection_type TEXT CHECK (connection_type IN ('manual', 'activity', 'book_count', 'book_pages')) DEFAULT 'manual',
  connection_id UUID, -- references activity id if connection_type is activity
  connection_metric TEXT CHECK (connection_metric IN ('count', 'sum_value', 'sum_duration')) DEFAULT 'count',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Set up Row Level Security for goals
ALTER TABLE goals ENABLE ROW LEVEL SECURITY;

DO $$ 
BEGIN
    DROP POLICY IF EXISTS "Users can view their own goals" ON goals;
    CREATE POLICY "Users can view their own goals" ON goals FOR SELECT USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can insert their own goals" ON goals;
    CREATE POLICY "Users can insert their own goals" ON goals FOR INSERT WITH CHECK (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can update their own goals" ON goals;
    CREATE POLICY "Users can update their own goals" ON goals FOR UPDATE USING (auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can delete their own goals" ON goals;
    CREATE POLICY "Users can delete their own goals" ON goals FOR DELETE USING (auth.uid() = user_id);
END $$;

ALTER TABLE goals 
ADD COLUMN IF NOT EXISTS connection_metric TEXT 
CHECK (connection_metric IN ('count', 'sum_value', 'sum_duration')) 
DEFAULT 'count';


ALTER TABLE daily_log_items 
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}'::jsonb;

ALTER TABLE books 
ADD COLUMN IF NOT EXISTS finished_at TIMESTAMPTZ;

-- Optional: Mark existing finished books with their updated_at time 
-- so they count towards your current goals
UPDATE books 
SET finished_at = updated_at 
WHERE status = 'finished' AND finished_at IS NULL;