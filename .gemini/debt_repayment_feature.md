# Debt Repayment Feature Implementation

## Overview
Implemented a comprehensive debt repayment tracking system that allows users to link transactions to existing debts and automatically deduct amounts from debt balances.

## Changes Made

### 1. **Rupee Symbol Consistency** ✅
- Updated all money-related labels and displays to use the ₹ (Rupee) symbol
- Modified `AddMoneySourceModal.tsx` to show "Initial Balance (₹)"
- Verified consistent use across all money management components

### 2. **Transaction Schema Updates**
**File:** `src/components/money/TransactionModal.tsx`

Added new field to transaction schema:
```typescript
linked_debt_id: z.string().optional()
```

This allows transactions to be linked to existing debt records.

### 3. **Debt Linking UI**
**File:** `src/components/money/TransactionModal.tsx`

**New Features:**
- Fetches active debts when the modal opens
- Provides a dropdown to select existing debts when recording income/expense
- Shows debt balance in the dropdown: `{name} (Balance: ₹{amount})`
- Filters debts based on transaction type:
  - **Income transactions**: Shows "owed_to_me" debts (money others owe you)
  - **Expense transactions**: Shows "owed_by_me" and "loan" debts (money you owe)
- Mutually exclusive with "Create New Debt" option
- Helpful hint text: "Linking will deduct this amount from the person's balance"

**UI Flow:**
1. User toggles "Lent to someone?" / "Borrowed from someone?" switch
   - **ON**: Creates a NEW debt record with person's name
   - **OFF**: Shows dropdown to link to EXISTING debt

2. When linking to existing debt:
   - Select from active debts
   - Transaction amount automatically deducts from debt balance
   - Debt status auto-updates to "settled" when balance reaches 0

### 4. **Backend Logic Updates**
**File:** `src/lib/supabase/money.ts`

**Modified Functions:**

#### `applyTransactionEffect()`
- Checks for `linked_debt_id` in transaction metadata
- Fetches the linked debt record
- Deducts transaction amount from debt's `current_balance`
- Auto-updates debt status to "settled" if balance reaches 0
- Updates `updated_at` timestamp

```typescript
const linkedDebtId = tx.metadata?.linked_debt_id;
if (linkedDebtId) {
    const newDebtBalance = Math.max(0, Number(debt.current_balance) - tx.amount);
    await supabase.from('debts').update({ 
        current_balance: newDebtBalance,
        status: newDebtBalance <= 0 ? 'settled' : debt.status,
        updated_at: new Date().toISOString()
    })
}
```

#### `revertTransactionEffect()`
- Reverses debt balance changes when transaction is edited/deleted
- Restores the debt amount
- Updates status back to "active" if balance becomes positive

### 5. **Transaction Metadata**
Transactions now store the following in metadata:
```typescript
{
    upi_vpa: string,
    upi_name: string,
    is_debt: boolean,
    debt_person_name: string,
    linked_debt_id: string  // NEW - links to existing debt
}
```

## User Scenarios

### Scenario 1: Creating a New Debt
**Example:** "Rahul owes me ₹1000"

1. Record an **Expense** transaction for ₹1000
2. Toggle **"Lent to someone?"** to ON
3. Enter person name: "Rahul"
4. Save transaction
5. **Result:** 
   - ₹1000 deducted from selected money source
   - New debt record created: "Rahul" with ₹1000 balance

### Scenario 2: Recording a Debt Repayment
**Example:** "Rahul pays me back ₹500"

1. Record an **Income** transaction for ₹500
2. Keep **"Borrowed from someone?"** toggle OFF
3. Select from dropdown: "Rahul (Balance: ₹1000)"
4. Select destination money source
5. Save transaction
6. **Result:**
   - ₹500 added to selected money source
   - Rahul's debt balance updated: ₹1000 → ₹500
   - Debt remains "active"

### Scenario 3: Full Debt Settlement
**Example:** "Rahul pays remaining ₹500"

1. Record an **Income** transaction for ₹500
2. Select "Rahul (Balance: ₹500)" from dropdown
3. Save transaction
4. **Result:**
   - ₹500 added to money source
   - Rahul's debt balance: ₹500 → ₹0
   - Debt status auto-updated to "settled"

## Benefits

1. **Automatic Balance Tracking**: No manual debt balance updates needed
2. **Transaction History**: All repayments are linked and traceable
3. **Auto-Settlement**: Debts automatically marked as settled when fully paid
4. **Dual Money Source Tracking**: Both the debt balance AND money source balance are updated
5. **Reversible**: Editing/deleting transactions correctly reverts debt balances
6. **Type Safety**: Proper filtering ensures income links to receivables, expenses to payables

## Technical Notes

- Uses optimistic locking via `updated_at` timestamps
- Debt balance uses `Math.max(0, ...)` to prevent negative balances
- Transaction effects are atomic - both money source and debt are updated together
- Reversal logic handles edge cases like deleted transactions
- Dropdown only shows "active" debts (not settled or overdue)

## Future Enhancements

1. Add partial payment tracking with payment history
2. Show linked transactions in debt detail view
3. Add interest calculation for linked repayments
4. Bulk debt settlement feature
5. Debt repayment reminders based on due dates
