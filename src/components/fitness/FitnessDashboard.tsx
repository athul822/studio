"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Flame, Footprints, MapPin, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { format, subDays } from "date-fns";
import { formatLocalDate, parseLocalDate } from "@/lib/utils/date";

type FitnessData = {
    date: string;
    step_count: number;
    calories_burned: number;
    distance_meters: number;
    heart_points: number;
};

export default function FitnessDashboard() {
    const [data, setData] = useState<FitnessData[]>([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const supabase = createClient();

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: fitnessData } = await supabase
            .from('fitness_data')
            .select('*')
            .eq('user_id', user.id)
            .order('date', { ascending: true })
            .gte('date', formatLocalDate(subDays(new Date(), 6)))
            .limit(7);

        if (fitnessData) {
            setData(fitnessData);
        }
        setLoading(false);
    };

    const handleSync = async () => {
        setSyncing(true);
        try {
            await fetch('/api/cron/sync-fitness'); // We'll create this or just call the service logic via an API
            await fetchData();
        } catch (error) {
            console.error("Sync failed", error);
        } finally {
            setSyncing(false);
        }
    };

    if (loading) return <div className="p-8 text-center text-slate-500">Loading fitness data...</div>;

    const today = data[data.length - 1] || { step_count: 0, calories_burned: 0, distance_meters: 0, heart_points: 0 };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Fitness</h2>
                    <p className="text-slate-500 text-sm">Your activity from Google Fit</p>
                </div>
                <Button variant="outline" size="sm" onClick={handleSync} disabled={syncing}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${syncing ? 'animate-spin' : ''}`} />
                    {syncing ? 'Syncing...' : 'Sync Now'}
                </Button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card className="border-none shadow-sm bg-indigo-50/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-slate-500 uppercase flex items-center gap-2">
                            <Footprints className="h-4 w-4 text-indigo-500" /> Steps
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-indigo-900">{today.step_count.toLocaleString()}</div>
                        <p className="text-[10px] text-indigo-600/70 font-semibold mt-1">TODAY</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-orange-50/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-slate-500 uppercase flex items-center gap-2">
                            <Flame className="h-4 w-4 text-orange-500" /> Calories
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-orange-900">{Math.round(today.calories_burned)}</div>
                        <p className="text-[10px] text-orange-600/70 font-semibold mt-1">KCAL</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-emerald-50/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-slate-500 uppercase flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-emerald-500" /> Distance
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-emerald-900">{(today.distance_meters / 1000).toFixed(2)}</div>
                        <p className="text-[10px] text-emerald-600/70 font-semibold mt-1">KM</p>
                    </CardContent>
                </Card>

                <Card className="border-none shadow-sm bg-rose-50/50">
                    <CardHeader className="pb-2">
                        <CardTitle className="text-xs font-medium text-slate-500 uppercase flex items-center gap-2">
                            <Activity className="h-4 w-4 text-rose-500" /> Heart Pts
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-black text-rose-900">{Math.round(today.heart_points)}</div>
                        <p className="text-[10px] text-rose-600/70 font-semibold mt-1">PTS</p>
                    </CardContent>
                </Card>
            </div>

            <Card className="border-none shadow-sm">
                <CardHeader>
                    <CardTitle className="text-base font-bold">Steps History</CardTitle>
                </CardHeader>
                <CardContent className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data}>
                            <XAxis
                                dataKey="date"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => format(parseLocalDate(value), 'EEE')}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                cursor={{ fill: 'rgba(0,0,0,0.05)' }}
                            />
                            <Bar dataKey="step_count" fill="#6366f1" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </CardContent>
            </Card>
        </div>
    );
}
