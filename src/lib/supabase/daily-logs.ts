import { createClient } from './client';
import type { DailyLog, DailyLogItem } from '@/lib/types';
import { goalsService } from './goals';

export async function getDailyLog(userId: string, date: string): Promise<{ log: DailyLog | null; items: DailyLogItem[] }> {
    const supabase = createClient();

    // Fetch the daily log for the given date
    const { data: log, error: logError } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', userId)
        .eq('date', date)
        .single();

    if (logError && logError.code !== 'PGRST116') { // PGRST116 = no rows returned
        console.error('Error fetching daily log:', logError);
        throw new Error(logError.message || 'Failed to fetch daily log', { cause: logError });
    }

    if (!log) {
        return { log: null, items: [] };
    }

    // Fetch the daily log items
    const { data: items, error: itemsError } = await supabase
        .from('daily_log_items')
        .select('*')
        .eq('daily_log_id', log.id)
        .order('created_at', { ascending: true });

    if (itemsError) {
        console.error('Error fetching daily log items:', itemsError);
        throw new Error(itemsError.message || 'Failed to fetch daily log items', { cause: itemsError });
    }

    return { log: log as DailyLog, items: (items || []) as DailyLogItem[] };
}

export async function saveDailyLog(
    userId: string,
    date: string,
    items: Array<{
        activity_id: string;
        status: 'done' | 'skipped';
        duration_minutes?: number;
        value?: number;
        note?: string;
        metadata?: Record<string, any>;
    }>,
    reflection?: string,
    mood?: number,
    energy?: number
): Promise<void> {
    const supabase = createClient();

    const { data: affectedActivityIds, error } = await supabase.rpc('save_daily_log', {
        p_date: date,
        p_items: items,
        p_reflection: reflection ?? null,
        p_mood: mood ?? null,
        p_energy: energy ?? null,
    });

    if (error) {
        console.error('Error saving daily log:', error);
        throw error;
    }

    const idsToSync = Array.isArray(affectedActivityIds) ? (affectedActivityIds as string[]) : [];
    for (const activityId of idsToSync) {
        await goalsService.syncConnectedGoals(userId, { type: 'activity', id: activityId });
    }
}

export async function copyDailyLog(userId: string, fromDate: string, toDate: string): Promise<void> {
    const { log, items } = await getDailyLog(userId, fromDate);

    if (!log || items.length === 0) {
        throw new Error('No data to copy from the selected date');
    }

    const itemsToCopy = items.map(item => ({
        activity_id: item.activity_id,
        status: item.status,
        duration_minutes: item.duration_minutes,
        value: item.value,
        note: item.note,
        metadata: item.metadata,
    }));

    await saveDailyLog(userId, toDate, itemsToCopy, log.reflection, log.mood, log.energy);
}

export async function getRecentLogs(userId: string, limit: number = 5): Promise<DailyLog[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('daily_logs')
        .select('*')
        .eq('user_id', userId)
        .not('reflection', 'is', null)
        .order('date', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching recent logs:', error);
        return [];
    }

    return data as DailyLog[];
}

export async function getDailyLogsWithItems(
    userId: string,
    startDate: string,
    endDate: string
): Promise<DailyLog[]> {
    const supabase = createClient();
    const { data, error } = await supabase
        .from('daily_logs')
        .select('*, items:daily_log_items(*)')
        .eq('user_id', userId)
        .gte('date', startDate)
        .lte('date', endDate)
        .order('date', { ascending: true });

    if (error) {
        console.error('Error fetching daily logs with items:', error);
        return [];
    }

    return (data || []) as DailyLog[];
}
