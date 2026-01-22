
-- 1. money_sources Table
CREATE TABLE IF NOT EXISTS money_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  source_type VARCHAR(50) NOT NULL, -- 'bank_account', 'wallet', 'investment', 'fd', 'credit_card', 'custom'
  current_balance DECIMAL(15, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'INR',
  icon VARCHAR(50), -- Lucide icon name
  color VARCHAR(50), -- Tailwind color class
  display_order INTEGER NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb, -- Store type-specific data
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. recurring_payments Table
CREATE TABLE IF NOT EXISTS recurring_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  amount DECIMAL(15, 2) NOT NULL,
  category VARCHAR(50),
  source_id UUID REFERENCES money_sources(id) ON DELETE SET NULL,
  frequency VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'
  start_date DATE NOT NULL,
  end_date DATE, -- NULL for indefinite
  next_due_date DATE NOT NULL,
  auto_execute BOOLEAN DEFAULT false,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'paused', 'completed', 'cancelled'
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. transactions Table
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL, -- 'income', 'expense', 'transfer'
  category VARCHAR(50), -- 'food', 'transport', 'salary', 'bonus', etc.
  description TEXT,
  amount DECIMAL(15, 2) NOT NULL,
  source_id UUID REFERENCES money_sources(id) ON DELETE SET NULL,
  destination_id UUID REFERENCES money_sources(id) ON DELETE SET NULL, -- For transfers
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  tags TEXT[], -- Array of tags for filtering
  recurring_payment_id UUID REFERENCES recurring_payments(id) ON DELETE SET NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. debts Table
CREATE TABLE IF NOT EXISTS debts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL, -- Person/Institution name
  type VARCHAR(20) NOT NULL, -- 'owed_to_me', 'owed_by_me', 'loan'
  description TEXT,
  principal_amount DECIMAL(15, 2) NOT NULL,
  current_balance DECIMAL(15, 2) NOT NULL,
  interest_rate DECIMAL(5, 2) DEFAULT 0, -- Annual percentage
  interest_type VARCHAR(20), -- 'simple', 'compound', 'none'
  start_date DATE NOT NULL,
  due_date DATE,
  status VARCHAR(20) DEFAULT 'active', -- 'active', 'settled', 'overdue'
  related_source_id UUID REFERENCES money_sources(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. debt_payments Table
CREATE TABLE IF NOT EXISTS debt_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  debt_id UUID NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
  amount DECIMAL(15, 2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source_id UUID REFERENCES money_sources(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. budgets Table
CREATE TABLE IF NOT EXISTS budgets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  month_year VARCHAR(7) NOT NULL, -- Format: 'YYYY-MM'
  alert_threshold INTEGER DEFAULT 80, -- Percentage (e.g., alert at 80%)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, category, month_year)
);

-- 7. net_worth_snapshots Table
CREATE TABLE IF NOT EXISTS net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_assets DECIMAL(15, 2) NOT NULL,
  total_liabilities DECIMAL(15, 2) NOT NULL,
  net_worth DECIMAL(15, 2) NOT NULL,
  breakdown JSONB, -- Detailed breakdown by source
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);

-- 8. money_source_templates Table
CREATE TABLE IF NOT EXISTS money_source_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL for system templates
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL, -- Array of money source configurations
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. audit_logs Table
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete'
  table_name VARCHAR(50) NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_money_sources_user ON money_sources(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_recurring_payments_user ON recurring_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_debts_user ON debts(user_id);
CREATE INDEX IF NOT EXISTS idx_budgets_user ON budgets(user_id);
CREATE INDEX IF NOT EXISTS idx_net_worth_user ON net_worth_snapshots(user_id);

-- RLS Enablement
ALTER TABLE money_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE net_worth_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE money_source_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
DO $$ 
BEGIN
    -- money_sources
    DROP POLICY IF EXISTS "Users can manage own money sources" ON money_sources;
    CREATE POLICY "Users can manage own money sources" ON money_sources FOR ALL USING (auth.uid() = user_id);

    -- transactions
    DROP POLICY IF EXISTS "Users can manage own transactions" ON transactions;
    CREATE POLICY "Users can manage own transactions" ON transactions FOR ALL USING (auth.uid() = user_id);

    -- recurring_payments
    DROP POLICY IF EXISTS "Users can manage own recurring payments" ON recurring_payments;
    CREATE POLICY "Users can manage own recurring payments" ON recurring_payments FOR ALL USING (auth.uid() = user_id);

    -- debts
    DROP POLICY IF EXISTS "Users can manage own debts" ON debts;
    CREATE POLICY "Users can manage own debts" ON debts FOR ALL USING (auth.uid() = user_id);

    -- debt_payments
    DROP POLICY IF EXISTS "Users can manage own debt payments" ON debt_payments;
    CREATE POLICY "Users can manage own debt payments" ON debt_payments FOR ALL USING (auth.uid() = user_id);

    -- budgets
    DROP POLICY IF EXISTS "Users can manage own budgets" ON budgets;
    CREATE POLICY "Users can manage own budgets" ON budgets FOR ALL USING (auth.uid() = user_id);

    -- net_worth_snapshots
    DROP POLICY IF EXISTS "Users can manage own snapshots" ON net_worth_snapshots;
    CREATE POLICY "Users can manage own snapshots" ON net_worth_snapshots FOR ALL USING (auth.uid() = user_id);

    -- money_source_templates
    DROP POLICY IF EXISTS "Users can view all templates" ON money_source_templates;
    CREATE POLICY "Users can view all templates" ON money_source_templates FOR SELECT USING (is_system = true OR auth.uid() = user_id);
    
    DROP POLICY IF EXISTS "Users can manage own templates" ON money_source_templates;
    CREATE POLICY "Users can manage own templates" ON money_source_templates FOR INSERT WITH CHECK (auth.uid() = user_id AND is_system = false);

    -- audit_logs
    DROP POLICY IF EXISTS "Users can view own audit logs" ON audit_logs;
    CREATE POLICY "Users can view own audit logs" ON audit_logs FOR SELECT USING (auth.uid() = user_id);
END $$;
