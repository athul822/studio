import { createClient } from './client';
import type { Goal } from '../types';
import { parseLocalDate } from '../utils/date';

export const goalsService = {
    async getGoals() {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('goals')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;
        return data as Goal[];
    },

    async createGoal(goal: Omit<Goal, 'id' | 'user_id' | 'created_at' | 'updated_at' | 'current_value'>) {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) throw new Error('User not authenticated');

        const { data, error } = await supabase
            .from('goals')
            .insert([
                {
                    ...goal,
                    user_id: user.id,
                    current_value: 0
                }
            ])
            .select()
            .single();

        if (error) throw error;
        return data as Goal;
    },

    async updateGoal(id: string, updates: Partial<Goal>) {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('goals')
            .update({ ...updates, updated_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as Goal;
    },

    async deleteGoal(id: string) {
        const supabase = createClient();
        const { error } = await supabase
            .from('goals')
            .delete()
            .eq('id', id);

        if (error) throw error;
    },

    async updateGoalProgress(id: string, delta: number) {
        const supabase = createClient();

        // We use a RPC or fetch-then-update for simplicity here, but a trigger or aggregate view might be better for scaled apps.
        // For now, let's just do a manual increment if needed, or better yet, let the connection logic handle it.

        const { data: goal, error: fetchError } = await supabase
            .from('goals')
            .select('current_value, target_value')
            .eq('id', id)
            .single();

        if (fetchError) throw fetchError;

        const newValue = Number(goal.current_value) + delta;
        const { data, error } = await supabase
            .from('goals')
            .update({
                current_value: newValue,
                status: newValue >= goal.target_value ? 'done' : 'active',
                updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select()
            .single();

        if (error) throw error;
        return data as Goal;
    },

    async refreshGoalFromActivity(goalId: string, activityId: string) {
        const supabase = createClient();

        // 1. Fetch goal to see what metric it uses
        const { data: goal, error: goalError } = await supabase
            .from('goals')
            .select('connection_metric')
            .eq('id', goalId)
            .single();

        if (goalError) throw goalError;

        // 2. Fetch all daily log items for this activity
        const { data, error } = await supabase
            .from('daily_log_items')
            .select('value, duration_minutes')
            .eq('activity_id', activityId)
            .eq('status', 'done');

        if (error) throw error;

        // 3. Calculate total based on metric
        let total = 0;
        const metric = goal.connection_metric || 'count';

        if (metric === 'count') {
            total = data.length;
        } else if (metric === 'sum_value') {
            total = data.reduce((acc, item) => acc + (Number(item.value) || 0), 0);
        } else if (metric === 'sum_duration') {
            total = data.reduce((acc, item) => acc + (item.duration_minutes || 0), 0);
        }

        return this.updateGoal(goalId, { current_value: total });
    },

    async refreshGoalFromBooks(goalId: string, type: 'book_count' | 'book_pages') {
        const supabase = createClient();

        // Fetch goal to get date range
        const { data: goal } = await supabase
            .from('goals')
            .select('start_date, end_date')
            .eq('id', goalId)
            .single();

        if (type === 'book_count') {
            let query = supabase
                .from('books')
                .select('*', { count: 'exact', head: true })
                .eq('status', 'finished');

            if (goal?.start_date) {
                query = query.gte('finished_at', goal.start_date);
            }
            if (goal?.end_date) {
                // End of day for end_date
                const end = parseLocalDate(goal.end_date);
                end.setHours(23, 59, 59, 999);
                query = query.lte('finished_at', end.toISOString());
            }

            const { count, error } = await query;

            if (error) throw error;
            return this.updateGoal(goalId, { current_value: count || 0 });
        } else {
            const { data, error } = await supabase
                .from('books')
                .select('current_page');

            if (error) throw error;
            const totalPages = data.reduce((acc, book) => acc + (book.current_page || 0), 0);
            return this.updateGoal(goalId, { current_value: totalPages });
        }
    },

    async syncConnectedGoals(userId: string, trigger: { type: 'activity', id: string } | { type: 'books' }) {
        const supabase = createClient();

        // Find goals that depend on this trigger
        let query = supabase.from('goals').select('*').eq('user_id', userId);

        if (trigger.type === 'activity') {
            query = query.eq('connection_type', 'activity').eq('connection_id', trigger.id);
        } else {
            query = query.in('connection_type', ['book_count', 'book_pages']);
        }

        const { data: goals, error } = await query;
        if (error) throw error;
        if (!goals || goals.length === 0) return;

        for (const goal of goals) {
            if (goal.connection_type === 'activity' && goal.connection_id) {
                await this.refreshGoalFromActivity(goal.id, goal.connection_id);
            } else if (goal.connection_type === 'book_count' || goal.connection_type === 'book_pages') {
                await this.refreshGoalFromBooks(goal.id, goal.connection_type);
            }
        }
    }
};
