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
        return { log: null, items: [] };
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
        return { log: log as DailyLog, items: [] };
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

    // Upsert the daily log
    const { data: log, error: logError } = await supabase
        .from('daily_logs')
        .upsert(
            {
                user_id: userId,
                date,
                reflection,
                mood,
                energy,
                updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id,date' }
        )
        .select()
        .single();

    if (logError) {
        console.error('Error upserting daily log:', logError);
        throw logError;
    }

    // Delete existing items for this log
    const { error: deleteError } = await supabase
        .from('daily_log_items')
        .delete()
        .eq('daily_log_id', log.id);

    if (deleteError) {
        console.error('Error deleting old daily log items:', deleteError);
        throw deleteError;
    }

    // Insert new items
    if (items.length > 0) {
        const itemsToInsert = items.map((item) => ({
            user_id: userId,
            daily_log_id: log.id,
            ...item,
        }));

        const { error: insertError } = await supabase
            .from('daily_log_items')
            .insert(itemsToInsert);

        if (insertError) {
            console.error('Error inserting daily log items:', insertError);
            throw insertError;
        }

        // Sync affected goals
        const affectedActivityIds = Array.from(new Set(items.map(item => item.activity_id)));
        for (const activityId of affectedActivityIds) {
            await goalsService.syncConnectedGoals(userId, { type: 'activity', id: activityId });
        }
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
