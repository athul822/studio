'use server';

import {
  addActivity as sbAddActivity,
  deleteActivity as sbDeleteActivity,
  getActivities as sbGetActivities,
  updateActivity as sbUpdateActivity,
} from '@/lib/supabase/activities';
import type { Activity } from '@/lib/types';

export async function getActivities(userId: string) {
  return await sbGetActivities(userId);
}

export async function addActivity(
  userId: string,
  activity: Omit<Activity, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
  return await sbAddActivity(userId, activity);
}

export async function updateActivity(
  userId: string,
  activityId: string,
  activity: Partial<Omit<Activity, 'id' | 'user_id'>>
) {
  await sbUpdateActivity(userId, activityId, activity);
}

export async function deleteActivity(userId: string, activityId: string) {
  await sbDeleteActivity(userId, activityId);
}
