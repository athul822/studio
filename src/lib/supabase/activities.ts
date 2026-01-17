import { createClient } from './server';
import { Activity } from '@/lib/types';

export async function getActivities(userId: string): Promise<Activity[]> {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('activities')
        .select('*')
        .eq('user_id', userId)
        .order('sort_order', { ascending: true });

    if (error) {
        console.error('Error fetching activities:', error);
        return [];
    }

    return data as Activity[];
}

export async function addActivity(
    userId: string,
    activity: Omit<Activity, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
    const supabase = await createClient();
    const { data, error } = await supabase
        .from('activities')
        .insert([
            {
                ...activity,
                user_id: userId,
            },
        ])
        .select()
        .single();

    if (error) {
        console.error('Error adding activity:', error);
        throw error;
    }

    return data.id;
}

export async function updateActivity(
    userId: string,
    activityId: string,
    activity: Partial<Omit<Activity, 'id' | 'user_id'>>
) {
    const supabase = await createClient();
    const { error } = await supabase
        .from('activities')
        .update(activity)
        .eq('id', activityId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error updating activity:', error);
        throw error;
    }
}

export async function deleteActivity(userId: string, activityId: string) {
    const supabase = await createClient();
    const { error } = await supabase
        .from('activities')
        .delete()
        .eq('id', activityId)
        .eq('user_id', userId);

    if (error) {
        console.error('Error deleting activity:', error);
        throw error;
    }
}
