import { createClient } from './client';
import { MoneySource, Transaction, RecurringPayment, Debt, Budget } from '@/lib/types';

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
    userId: string,
    transaction: Omit<Transaction, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = createClient();

    // In a real app, this should be a database transaction or function
    // to ensure atomicity of transaction logging and balance updating.
    const { data, error } = await supabase
        .from('transactions')
        .insert([{ ...transaction, user_id: userId }])
        .select()
        .single();

    if (error) throw error;

    // Update balances
    if (transaction.type === 'expense' && transaction.source_id) {
        await updateSourceBalance(userId, transaction.source_id, -transaction.amount);
    } else if (transaction.type === 'income' && transaction.source_id) {
        await updateSourceBalance(userId, transaction.source_id, transaction.amount);
    } else if (transaction.type === 'transfer' && transaction.source_id && transaction.destination_id) {
        await updateSourceBalance(userId, transaction.source_id, -transaction.amount);
        await updateSourceBalance(userId, transaction.destination_id, transaction.amount);
    }

    return data as Transaction;
}

async function updateSourceBalance(userId: string, sourceId: string, delta: number) {
    const supabase = createClient();

    // Fetch current balance first to be safe, or use a RPC call for atomic increment
    const { data: source } = await supabase
        .from('money_sources')
        .select('current_balance')
        .eq('id', sourceId)
        .eq('user_id', userId)
        .single();

    if (source) {
        const newBalance = Number(source.current_balance) + delta;
        await supabase
            .from('money_sources')
            .update({ current_balance: newBalance })
            .eq('id', sourceId)
            .eq('user_id', userId);
    }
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
