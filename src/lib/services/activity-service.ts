'use server';

import {
  addActivity as fbAddActivity,
  deleteActivity as fbDeleteActivity,
  getActivities as fbGetActivities,
  updateActivity as fbUpdateActivity,
} from '@/lib/firebase/firestore';
import type {Activity} from '@/lib/types';

export async function getActivities(userId: string) {
  return await fbGetActivities(userId);
}

export async function addActivity(
  userId: string,
  activity: Omit<Activity, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
  return await fbAddActivity(userId, activity);
}

export async function updateActivity(
  userId: string,
  activityId: string,
  activity: Partial<Omit<Activity, 'id' | 'user_id'>>
) {
  await fbUpdateActivity(userId, activityId, activity);
}

export async function deleteActivity(userId: string, activityId: string) {
  await fbDeleteActivity(userId, activityId);
}
