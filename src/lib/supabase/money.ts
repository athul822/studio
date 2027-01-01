import { createClient } from './client';
import { MoneySource, Transaction, RecurringPayment, Debt, Budget, SavingsGoal, TransactionType } from '@/lib/types';
import { getMonthDateRange } from '@/lib/utils/date';

// Money Sources
export async function getMoneySources(userId: string): Promise<MoneySource[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('money_sources')
        .select('*')
        .eq('user_id', userId)
        .order('display_order', { ascending: true });

    if (error) {
        console.error('Error fetching money sources:', error);
        return [];
    }
    return data as MoneySource[];
}

export async function addMoneySource(
    userId: string,
    source: Omit<MoneySource, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('money_sources')
        .insert([{ ...source, user_id: userId }])
        .select()
        .single();

    if (error) throw error;
    return data as MoneySource;
}

export async function updateMoneySource(
    userId: string,
    sourceId: string,
    updates: Partial<Omit<MoneySource, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('money_sources')
        .update(updates)
        .eq('id', sourceId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return data as MoneySource;
}

export async function deleteMoneySource(userId: string, sourceId: string) {
    const supabase = createClient();
    const { error } = await supabase
        .from('money_sources')
        .delete()
        .eq('id', sourceId)
        .eq('user_id', userId);

    if (error) throw error;
}

export type TransactionFilters = {
    monthYear?: string; // YYYY-MM
    sourceId?: string | 'all';
    type?: TransactionType | 'all';
    category?: string | 'all';
    search?: string;
};

export async function getFilteredTransactions(userId: string, filters: TransactionFilters): Promise<Transaction[]> {
    const supabase = createClient();
    let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false });

    if (filters.monthYear) {
        const { startDate, endDate } = getMonthDateRange(filters.monthYear);
        query = query.gte('transaction_date', startDate).lt('transaction_date', endDate);
    }

    if (filters.sourceId && filters.sourceId !== 'all') {
        const sourceId = filters.sourceId;
        query = query.or(`source_id.eq.${sourceId},destination_id.eq.${sourceId}`);
    }

    if (filters.type && filters.type !== 'all') {
        query = query.eq('type', filters.type);
    }

    if (filters.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
    }

    if (filters.search && filters.search.trim()) {
        const term = filters.search.trim();
        query = query.or(`description.ilike.%${term}%,category.ilike.%${term}%`);
    }

    const { data, error } = await query;

    if (error) {
        console.error('Error fetching filtered transactions:', error);
        return [];
    }
    return data as Transaction[];
}

// Transactions
export async function getTransactions(userId: string, limit = 50): Promise<Transaction[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('transaction_date', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching transactions:', error);
        return [];
    }
    return data as Transaction[];
}

export async function addTransaction(
    _userId: string,
    transaction: Omit<Transaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('create_transaction', {
        p_type: transaction.type,
        p_amount: transaction.amount,
        p_category: transaction.category ?? null,
        p_description: transaction.description ?? null,
        p_source_id: transaction.source_id || null,
        p_destination_id: transaction.destination_id || null,
        p_transaction_date: transaction.transaction_date,
        p_tags: transaction.tags ?? null,
        p_recurring_payment_id: transaction.recurring_payment_id || null,
        p_metadata: transaction.metadata ?? {},
    });

    if (error) throw error;
    return data as Transaction;
}

export async function updateTransaction(
    _userId: string,
    transactionId: string,
    updates: Partial<Omit<Transaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
    const supabase = createClient();
    const { data, error } = await supabase.rpc('update_transaction', {
        p_transaction_id: transactionId,
        p_type: updates.type,
        p_amount: updates.amount,
        p_category: updates.category ?? null,
        p_description: updates.description ?? null,
        p_source_id: updates.source_id || null,
        p_destination_id: updates.destination_id || null,
        p_transaction_date: updates.transaction_date ?? null,
        p_tags: updates.tags ?? null,
        p_recurring_payment_id: updates.recurring_payment_id || null,
        p_metadata: updates.metadata ?? null,
    });

    if (error) throw error;
    return data as Transaction;
}

export async function deleteTransaction(_userId: string, transactionId: string) {
    const supabase = createClient();
    const { error } = await supabase.rpc('delete_transaction', {
        p_transaction_id: transactionId,
    });

    if (error) throw error;
}

// Recurring Payments
export async function getRecurringPayments(userId: string): Promise<RecurringPayment[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('recurring_payments')
        .select('*')
        .eq('user_id', userId)
        .order('next_due_date', { ascending: true });

    if (error) return [];
    return data as RecurringPayment[];
}

// Debts
export async function getDebts(userId: string): Promise<Debt[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('debts')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) return [];
    return data as Debt[];
}

export async function addDebt(
    userId: string,
    debt: Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('debts')
        .insert([{ ...debt, user_id: userId }])
        .select()
        .single();

    if (error) throw error;
    return data as Debt;
}

export async function updateDebt(
    userId: string,
    debtId: string,
    updates: Partial<Omit<Debt, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('debts')
        .update(updates)
        .eq('id', debtId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return data as Debt;
}

export async function deleteDebt(userId: string, debtId: string) {
    const supabase = createClient();
    const { error } = await supabase
        .from('debts')
        .delete()
        .eq('id', debtId)
        .eq('user_id', userId);

    if (error) throw error;
}

// Budgets
export async function getBudgets(userId: string, monthYear: string): Promise<Budget[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('budgets')
        .select('*')
        .eq('user_id', userId)
        .eq('month_year', monthYear);

    if (error) return [];
    return data as Budget[];
}

export async function addBudget(
    userId: string,
    budget: Omit<Budget, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('budgets')
        .insert([{ ...budget, user_id: userId }])
        .select()
        .single();

    if (error) throw error;
    return data as Budget;
}

export async function updateBudget(
    userId: string,
    budgetId: string,
    updates: Partial<Omit<Budget, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('budgets')
        .update(updates)
        .eq('id', budgetId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return data as Budget;
}

export async function deleteBudget(userId: string, budgetId: string) {
    const supabase = createClient();
    const { error } = await supabase
        .from('budgets')
        .delete()
        .eq('id', budgetId)
        .eq('user_id', userId);

    if (error) throw error;
}

// Savings Goals
export async function getSavingsGoals(userId: string): Promise<SavingsGoal[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('savings_goals')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

    if (error) return [];
    return data as SavingsGoal[];
}

export async function addSavingsGoal(
    userId: string,
    goal: Omit<SavingsGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('savings_goals')
        .insert([{ ...goal, user_id: userId }])
        .select()
        .single();

    if (error) throw error;
    return data as SavingsGoal;
}

export async function updateSavingsGoal(
    userId: string,
    goalId: string,
    updates: Partial<Omit<SavingsGoal, 'id' | 'user_id' | 'created_at' | 'updated_at'>>
) {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('savings_goals')
        .update(updates)
        .eq('id', goalId)
        .eq('user_id', userId)
        .select()
        .single();

    if (error) throw error;
    return data as SavingsGoal;
}

export async function deleteSavingsGoal(userId: string, goalId: string) {
    const supabase = createClient();
    const { error } = await supabase
        .from('savings_goals')
        .delete()
        .eq('id', goalId)
        .eq('user_id', userId);

    if (error) throw error;
}

// Categories
export async function getUsedCategories(userId: string): Promise<{ category: string; type: TransactionType }[]> {
    const supabase = createClient();
    // We fetch all transactions to get unique categories. 
    // Ideally we would use a .rpc() call for 'select distinct category, type' but 
    // for now we'll fetch fields and dedup on client to avoid SQL creation.
    const { data, error } = await supabase
        .from('transactions')
        .select('category, type')
        .eq('user_id', userId);

    if (error) {
        console.error('Error fetching categories:', error);
        return [];
    }

    // Deduplicate
    const unique = new Map<string, { category: string; type: TransactionType }>();
    data.forEach((item: any) => {
        const key = `${item.type}-${item.category}`;
        if (!unique.has(key)) {
            unique.set(key, { category: item.category, type: item.type });
        }
    });

    return Array.from(unique.values());
}
