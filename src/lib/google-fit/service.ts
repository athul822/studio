import { google } from 'googleapis';
import { googleFitClient } from './client';
import { createClient } from '@/lib/supabase/server';

export const fitnessService = {
    async getAuthUrl() {
        return googleFitClient.generateAuthUrl({
            access_type: 'offline', // Crucial for getting a refresh token
            scope: [
                'https://www.googleapis.com/auth/fitness.activity.read',
                'https://www.googleapis.com/auth/fitness.body.read',
                'https://www.googleapis.com/auth/fitness.location.read',
            ],
            prompt: 'consent', // Force consent to ensure we get a refresh token
        });
    },

    async getTokens(code: string) {
        const { tokens } = await googleFitClient.getToken(code);
        return tokens;
    },

    async saveTokens(userId: string, tokens: any) {
        const supabase = await createClient();

        // We only update refresh_token if it's present (it might not be returned on subsequent refreshing)
        const updates: any = {
            access_token: tokens.access_token,
            expiry_date: tokens.expiry_date,
            scope: tokens.scope,
            updated_at: new Date().toISOString(),
        };

        if (tokens.refresh_token) {
            updates.refresh_token = tokens.refresh_token;
        }

        const { error } = await supabase
            .from('google_fit_tokens')
            .upsert({
                user_id: userId,
                ...updates
            });

        if (error) throw error;
    },

    async getStoredTokens(userId: string) {
        const supabase = await createClient();
        const { data, error } = await supabase
            .from('google_fit_tokens')
            .select('*')
            .eq('user_id', userId)
            .single();

        if (error) return null;
        return data;
    },

    async getFitnessData(userId: string, startTime: number, endTime: number) {
        const tokens = await this.getStoredTokens(userId);
        if (!tokens) throw new Error("No Google Fit tokens found");

        googleFitClient.setCredentials({
            access_token: tokens.access_token,
            refresh_token: tokens.refresh_token,
            expiry_date: tokens.expiry_date,
        });

        // Handle token refresh if needed (googleapis handles this automatically if refresh_token is set)
        // But we might want to capture the new token and save it back
        googleFitClient.on('tokens', async (newTokens) => {
            await this.saveTokens(userId, newTokens);
        });

        const fitness = google.fitness({ version: 'v1', auth: googleFitClient });

        // 1. Steps & Distance & Calories (Aggregate)
        const response = await fitness.users.dataset.aggregate({
            userId: 'me',
            requestBody: {
                aggregateBy: [
                    { dataTypeName: 'com.google.step_count.delta', dataSourceId: 'derived:com.google.step_count.delta:com.google.android.gms:estimated_steps' },
                    { dataTypeName: 'com.google.calories.expended', dataSourceId: 'derived:com.google.calories.expended:com.google.android.gms:merge_calories_expended' },
                    { dataTypeName: 'com.google.distance.delta', dataSourceId: 'derived:com.google.distance.delta:com.google.android.gms:merge_distance_delta' },
                    { dataTypeName: 'com.google.heart_minutes', dataSourceId: 'derived:com.google.heart_minutes:com.google.android.gms:merge_heart_minutes' },
                ],
                bucketByTime: { durationMillis: 86400000 }, // Daily buckets
                startTimeMillis: startTime,
                endTimeMillis: endTime,
            },
        });

        return response.data;
    },

    async syncDailyData(userId: string) {
        // Sync for today and yesterday to ensure we catch up
        const now = new Date();
        const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime();
        const startOfYesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1, 0, 0, 0, 0).getTime();

        try {
            const data = await this.getFitnessData(userId, startOfYesterday, endOfDay);

            if (!data.bucket) return;

            const supabase = await createClient();

            for (const bucket of data.bucket) {
                const date = new Date(parseInt(bucket.startTimeMillis!)).toISOString().split('T')[0];

                let stepCount = 0;
                let calories = 0;
                let distance = 0;
                let heartPoints = 0;

                bucket.dataset?.forEach(ds => {
                    ds.point?.forEach(p => {
                        const val = p.value?.[0];
                        if (!val) return;

                        if (ds.dataSourceId?.includes('step_count')) {
                            stepCount += val.intVal || 0;
                        } else if (ds.dataSourceId?.includes('calories')) {
                            calories += val.fpVal || 0;
                        } else if (ds.dataSourceId?.includes('distance')) {
                            distance += val.fpVal || 0;
                        } else if (ds.dataSourceId?.includes('heart_minutes')) {
                            heartPoints += val.fpVal || 0;
                        }
                    });
                });

                // Upsert into Supabase
                await supabase.from('fitness_data').upsert({
                    user_id: userId,
                    date: date,
                    step_count: stepCount,
                    calories_burned: calories,
                    distance_meters: distance,
                    heart_points: heartPoints,
                    updated_at: new Date().toISOString()
                }, {
                    onConflict: 'user_id,date'
                });
            }
        } catch (error) {
            console.error("Sync failed:", error);
            throw error;
        }
    }
};
