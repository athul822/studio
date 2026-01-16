'use server';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  updateDoc,
} from 'firebase/firestore';

import {app} from '@/lib/firebase/config';
import {Activity} from '@/lib/types';

const db = getFirestore(app);

export async function getActivities(userId: string): Promise<Activity[]> {
  const activitiesCol = collection(db, 'users', userId, 'activities');
  const snapshot = await getDocs(activitiesCol);
  return snapshot.docs.map(
    (doc) => ({...(doc.data() as Omit<Activity, 'id'>), id: doc.id})
  );
}

export async function addActivity(
  userId: string,
  activity: Omit<Activity, 'id' | 'user_id' | 'created_at' | 'updated_at'>
) {
  const activitiesCol = collection(db, 'users', userId, 'activities');
  const now = new Date().toISOString();
  const docRef = await addDoc(activitiesCol, {
    ...activity,
    user_id: userId,
    created_at: now,
    updated_at: now,
  });
  return docRef.id;
}

export async function updateActivity(
  userId: string,
  activityId: string,
  activity: Partial<Omit<Activity, 'id' | 'user_id'>>
) {
  const activityRef = doc(db, 'users', userId, 'activities', activityId);
  const now = new Date().toISOString();
  await updateDoc(activityRef, {...activity, updated_at: now});
}

export async function deleteActivity(userId: string, activityId: string) {
  const activityRef = doc(db, 'users', userId, 'activities', activityId);
  await deleteDoc(activityRef);
}
