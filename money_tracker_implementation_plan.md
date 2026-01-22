# Money Tracker - Complete Implementation Plan

## Table of Contents
1. [Database Schema](#database-schema)
2. [Feature Specifications](#feature-specifications)
3. [UI/UX Mockups](#uiux-mockups)
4. [API Endpoints](#api-endpoints)
5. [Security & RLS Policies](#security--rls-policies)
6. [Performance Considerations](#performance-considerations)
7. [Integration Guide](#integration-guide)

---

## Database Schema

### 1. money_sources Table
Stores all money sources (bank accounts, wallets, investments, etc.)

```sql
CREATE TABLE money_sources (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  source_type VARCHAR(50) NOT NULL, -- 'bank_account', 'wallet', 'investment', 'fd', 'credit_card', 'custom'
  current_balance DECIMAL(15, 2) NOT NULL DEFAULT 0,
  currency VARCHAR(3) DEFAULT 'INR',
  icon VARCHAR(50), -- Lucide icon name
  color VARCHAR(50), -- Tailwind color class
  display_order INTEGER,
  metadata JSONB DEFAULT '{}', -- Store type-specific data
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_money_sources_user ON money_sources(user_id);
CREATE INDEX idx_money_sources_type ON money_sources(source_type);
CREATE INDEX idx_money_sources_active ON money_sources(is_active) WHERE is_active = true;

-- RLS Policy
ALTER TABLE money_sources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own money sources"
  ON money_sources FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own money sources"
  ON money_sources FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own money sources"
  ON money_sources FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own money sources"
  ON money_sources FOR DELETE
  USING (auth.uid() = user_id);
```

**Metadata Examples by Type:**
- **bank_account**: `{ "accountNumber": "****1234", "bankName": "HDFC", "ifscCode": "HDFC0001234" }`
- **credit_card**: `{ "cardNumber": "****5678", "creditLimit": 100000, "billingDate": 5, "dueDate": 20 }`
- **investment**: `{ "platform": "Zerodha", "type": "stocks", "purchaseValue": 50000 }`
- **fd**: `{ "accountNumber": "FD12345", "maturityDate": "2027-01-01", "interestRate": 6.5 }`

---

### 2. transactions Table
Stores all financial transactions

```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_transactions_user ON transactions(user_id);
CREATE INDEX idx_transactions_source ON transactions(source_id);
CREATE INDEX idx_transactions_type ON transactions(type);
CREATE INDEX idx_transactions_category ON transactions(category);
CREATE INDEX idx_transactions_date ON transactions(transaction_date DESC);
CREATE INDEX idx_transactions_tags ON transactions USING GIN(tags);

-- RLS Policy
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own transactions"
  ON transactions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own transactions"
  ON transactions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own transactions"
  ON transactions FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own transactions"
  ON transactions FOR DELETE
  USING (auth.uid() = user_id);
```

**Categories:**
- **Income**: salary, bonus, freelance, investment_return, gift, other_income
- **Expense**: food, transport, shopping, entertainment, utilities, insurance, healthcare, education, rent, emi, subscription, other_expense

---

### 3. recurring_payments Table
Manages recurring/scheduled payments

```sql
CREATE TABLE recurring_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_recurring_payments_user ON recurring_payments(user_id);
CREATE INDEX idx_recurring_payments_next_due ON recurring_payments(next_due_date);
CREATE INDEX idx_recurring_payments_status ON recurring_payments(status) WHERE status = 'active';

-- RLS Policy
ALTER TABLE recurring_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own recurring payments"
  ON recurring_payments FOR ALL
  USING (auth.uid() = user_id);
```

---

### 4. debts Table
Tracks debts and loans

```sql
CREATE TABLE debts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_debts_user ON debts(user_id);
CREATE INDEX idx_debts_type ON debts(type);
CREATE INDEX idx_debts_status ON debts(status);

-- RLS Policy
ALTER TABLE debts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own debts"
  ON debts FOR ALL
  USING (auth.uid() = user_id);
```

---

### 5. debt_payments Table
Tracks payments made towards debts

```sql
CREATE TABLE debt_payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  debt_id UUID NOT NULL REFERENCES debts(id) ON DELETE CASCADE,
  amount DECIMAL(15, 2) NOT NULL,
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  source_id UUID REFERENCES money_sources(id) ON DELETE SET NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_debt_payments_user ON debt_payments(user_id);
CREATE INDEX idx_debt_payments_debt ON debt_payments(debt_id);

-- RLS Policy
ALTER TABLE debt_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own debt payments"
  ON debt_payments FOR ALL
  USING (auth.uid() = user_id);
```

---

### 6. budgets Table
Monthly budget allocations by category

```sql
CREATE TABLE budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  amount DECIMAL(15, 2) NOT NULL,
  month_year VARCHAR(7) NOT NULL, -- Format: 'YYYY-MM'
  alert_threshold INTEGER DEFAULT 80, -- Percentage (e.g., alert at 80%)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, category, month_year)
);

-- Indexes
CREATE INDEX idx_budgets_user ON budgets(user_id);
CREATE INDEX idx_budgets_month ON budgets(month_year);

-- RLS Policy
ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own budgets"
  ON budgets FOR ALL
  USING (auth.uid() = user_id);
```

---

### 7. net_worth_snapshots Table
Historical net worth tracking

```sql
CREATE TABLE net_worth_snapshots (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  total_assets DECIMAL(15, 2) NOT NULL,
  total_liabilities DECIMAL(15, 2) NOT NULL,
  net_worth DECIMAL(15, 2) NOT NULL,
  breakdown JSONB, -- Detailed breakdown by source
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, snapshot_date)
);

-- Indexes
CREATE INDEX idx_net_worth_user ON net_worth_snapshots(user_id);
CREATE INDEX idx_net_worth_date ON net_worth_snapshots(snapshot_date DESC);

-- RLS Policy
ALTER TABLE net_worth_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own net worth snapshots"
  ON net_worth_snapshots FOR ALL
  USING (auth.uid() = user_id);
```

---

### 8. money_source_templates Table
Pre-built and custom templates

```sql
CREATE TABLE money_source_templates (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE, -- NULL for system templates
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL, -- Array of money source configurations
  is_system BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_templates_user ON money_source_templates(user_id);
CREATE INDEX idx_templates_system ON money_source_templates(is_system) WHERE is_system = true;

-- RLS Policy
ALTER TABLE money_source_templates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all templates"
  ON money_source_templates FOR SELECT
  USING (is_system = true OR auth.uid() = user_id);

CREATE POLICY "Users can manage own templates"
  ON money_source_templates FOR INSERT
  WITH CHECK (auth.uid() = user_id AND is_system = false);
```

---

### 9. audit_logs Table
Security and compliance tracking

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete'
  table_name VARCHAR(50) NOT NULL,
  record_id UUID,
  old_data JSONB,
  new_data JSONB,
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX idx_audit_user ON audit_logs(user_id);
CREATE INDEX idx_audit_table ON audit_logs(table_name);
CREATE INDEX idx_audit_created ON audit_logs(created_at DESC);

-- RLS Policy
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own audit logs"
  ON audit_logs FOR SELECT
  USING (auth.uid() = user_id);
```

---

## Feature Specifications

### Feature 1: Money Source Management

**Description**: Users can create and manage multiple money sources (bank accounts, wallets, investments, etc.)

**Acceptance Criteria**:
- [ ] User can create a new money source with name, type, initial balance
- [ ] Support 6 types: Bank Account, Wallet, Investment, FD, Credit Card, Custom
- [ ] Each source displays current balance
- [ ] User can edit source details
- [ ] User can delete source (with confirmation)
- [ ] User can reorder sources (drag-and-drop)
- [ ] User can mark sources as active/inactive

**UI Components**:
- Money source card (showing name, type, balance, icon)
- Add money source modal
- Edit money source modal
- Delete confirmation dialog

**Estimat**: 3-4 days

---

### Feature 2: Transaction Logging

**Description**: Users can log income, expenses, and transfers between sources

**Acceptance Criteria**:
- [ ] User can create income transaction
- [ ] User can create expense transaction
- [ ] User can transfer between sources
- [ ] Transaction form validates amount > 0
- [ ] Balance updates automatically
- [ ] User can select category
- [ ] User can add tags
- [ ] User can add notes/description
- [ ] Transaction appears in history immediately

**UI Components**:
- Transaction form (with type selector)
- Category dropdown
- Tag input
- Date picker
- Transaction list/table

**Estimate**: 2-3 days

---

### Feature 3: Recurring Payments

**Description**: Users can set up automatic or scheduled recurring payments

**Acceptance Criteria**:
- [ ] User can create recurring payment
- [ ] Support frequencies: Daily, Weekly, Monthly, Quarterly, Yearly
- [ ] Optional auto-execution
- [ ] User can pause/resume recurring payment
- [ ] User can manually execute payment
- [ ] System checks due payments daily
- [ ] Notifications for due payments
- [ ] History of executed payments

**UI Components**:
- Recurring payment form
- Frequency selector
- Payment schedule calendar
- Pause/Resume button
- Execute now button

**Estimate**: 4-5 days

---

### Feature 4: Debt & Loan Tracking

**Description**: Track money owed to/by user, with interest calculations

**Acceptance Criteria**:
- [ ] User can create debt entry
- [ ] Support types: Owed to me, Owed by me, Loan
- [ ] Calculate simple/compound interest
- [ ] User can log payments towards debt
- [ ] Automatically update balance
- [ ] Mark as settled when balance = 0
- [ ] Track overdue debts
- [ ] Show payment history

**UI Components**:
- Debt form
- Payment form
- Interest calculator
- Payment history list
- Status indicator

**Estimate**: 3-4 days

---

### Feature 5: Budget Planning

**Description**: Users can set monthly budgets per category and track spending

**Acceptance Criteria**:
- [ ] User can set budget for each category
- [ ] Display spending vs budget
- [ ] Show percentage spent
- [ ] Alert when reaching threshold (e.g., 80%)
- [ ] Visual progress bars
- [ ] Month-over-month comparison
- [ ] Budget recommendations

**UI Components**:
- Budget form
- Progress bars
- Alert notifications
- Category breakdown chart

**Estimate**: 4-5 days

---

### Feature 6: Financial Reports

**Description**: Comprehensive financial reporting and analytics

**Acceptance Criteria**:
- [ ] Net worth report (assets - liabilities)
- [ ] Cash flow report (income vs expenses)
- [ ] Category-wise spending breakdown
- [ ] Source-wise balance distribution
- [ ] Monthly/Quarterly/Yearly views
- [ ] Trend charts
- [ ] Export as PDF/CSV

**UI Components**:
- Report dashboard
- Chart components (line, bar, pie)
- Date range selector
- Export buttons

**Estimate**: 4-5 days

---

## UI/UX Mockups

### Dashboard Layout
```
┌─────────────────────────────────────────────────────────┐
│  💰 Money Tracker                          [+ Add]       │
├─────────────────────────────────────────────────────────┤
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │ Net Worth    │  │ This Month   │  │ Savings      │  │
│  │ ₹3,45,000    │  │ +₹30,000     │  │ 40%          │  │
│  │ ▲ +₹12,500   │  │ Income       │  │ ▲ Great!     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│                                                           │
│  📊 Money Sources                         [View All]     │
│  ┌──────────────────────────────────────────────────┐  │
│  │ 🏦 Primary Bank          ₹1,50,000  ────────────  │  │
│  │ 💰 Wallet                ₹5,000     ───           │  │
│  │ 📈 Investment            ₹1,10,000  ──────────    │  │
│  │ 💳 Credit Card          -₹25,000    ──            │  │
│  │ 🏛️  Emergency FD          ₹80,000    ──────        │  │
│  └──────────────────────────────────────────────────┘  │
│                                                           │
│  📝 Recent Transactions                   [View All]     │
│  ┌──────────────────────────────────────────────────┐  │
│  │ ↓ Lunch         Food        -₹500    Today       │  │
│  │ ↑ Salary        Income    +₹75,000   Jan 1       │  │
│  │ ↓ Netflix       Subscription -₹199   Jan 1       │  │
│  └──────────────────────────────────────────────────┘  │
│                                                           │
│  🎯 Budget Status                        [Manage]        │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Food        ████████░░  ₹4,000/₹5,000  (80%)     │  │
│  │ Transport   ██████░░░░  ₹3,000/₹5,000  (60%)     │  │
│  │ Shopping    ███░░░░░░░  ₹1,500/₹5,000  (30%)     │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## API Endpoints

### Money Sources

**GET /api/money-sources**
- Get all money sources for current user
- Query params: `?type=bank_account&active=true`

**POST /api/money-sources**
- Create new money source
- Body: `{ name, sourceType, currentBalance, currency, metadata }`

**PUT /api/money-sources/:id**
- Update money source
- Body: `{ name, currentBalance, metadata }`

**DELETE /api/money-sources/:id**
- Delete money source

---

### Transactions

**GET /api/transactions**
- Get all transactions
- Query params: `?type=expense&category=food&from=2026-01-01&to=2026-01-31`

**POST /api/transactions**
- Create transaction
- Body: `{ type, category, amount, sourceId, description, transactionDate }`

**PUT /api/transactions/:id**
- Update transaction

**DELETE /api/transactions/:id**
- Delete transaction

---

### Reports

**GET /api/reports/net-worth**
- Get current net worth and historical data
- Query params: `?period=6m`

**GET /api/reports/cash-flow**
- Get cash flow report
- Query params: `?from=2026-01-01&to=2026-01-31`

**GET /api/reports/budget**
- Get budget status
- Query params: `?month=2026-01`

---

## Security & RLS Policies

All tables have Row-Level Security enabled. Users can only:
- **SELECT**: Their own records
- **INSERT**: Records with their user_id
- **UPDATE**: Their own records
- **DELETE**: Their own records

**Additional Security**:
- Sensitive data (account numbers) stored encrypted
- All financial operations logged in audit_logs
- Rate limiting on API endpoints
- Input validation with Zod schemas
- HTTPS enforced

---

## Performance Considerations

**Database Optimization**:
- Indexes on frequently queried columns
- Partitioning for large transaction tables
- Materialized views for complex reports

**Caching Strategy**:
- Cache dashboard summary (5 min TTL)
- Cache reports (1 hour TTL)
- Real-time updates via Supabase subscriptions

**Query Optimization**:
- Use pagination for transaction lists
- Lazy load old transactions
- Aggregate queries at database level

---

## Integration Guide

### With Existing LifeSync Features

**1. Goals Integration**:
- Link money sources to financial goals
- Track progress towards goal amount
- Automated savings transfers

**2. Activities Integration**:
- Link expenses to activities (gym fees, etc.)
- Track activity-related spending

**3. AI Integration (Genkit)**:
- Spending pattern analysis
- Budget recommendations
- Anomaly detection

**4. Notifications**:
- Budget alerts
- Recurring payment reminders
- Large expense warnings

---

## Implementation Checklist

**Week 1-2: MVP**
- [ ] Database migration
- [ ] Money source CRUD
- [ ] Transaction logging
- [ ] Net worth calculation
- [ ] Basic dashboard

**Week 3-4: Core Features**
- [ ] Recurring payments
- [ ] Debt tracking
- [ ] Category filtering
- [ ] Cash flow reports

**Week 5-6: Advanced**
- [ ] Budget planning
- [ ] Templates
- [ ] Advanced reports

**Week 7-8: AI**
- [ ] Spending insights
- [ ] Smart categorization
- [ ] Forecasting

**Week 9-10: Polish**
- [ ] Mobile optimization
- [ ] Dark mode
- [ ] Performance tuning
- [ ] Accessibility

---

**This is your complete implementation plan. Start with the database schema and work through each feature tier systematically. Good luck! 🚀**
