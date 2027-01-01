"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Flame, Footprints, MapPin, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Bar, BarChart, ResponsiveContainer, XAxis, Tooltip } from "recharts";
import { format, subDays } from "date-fns";
import { formatLocalDate, parseLocalDate } from "@/lib/utils/date";
import { GoogleFitConnect } from "./GoogleFitConnect";

type FitnessData = {
    date: string;
    step_count: number;
    calories_burned: number;
    distance_meters: number;
    heart_points: number;
};

export default function FitnessDashboard() {
    const [data, setData] = useState<FitnessData[]>([]);
    const [isConnected, setIsConnected] = useState<boolean | null>(null);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);

    const fetchData = useCallback(async () => {
        const supabase = createClient();
        const {
            data: { user },
        } = await supabase.auth.getUser();
        if (!user) return;

        const { data: tokenData } = await supabase
            .from("google_fit_tokens")
            .select("user_id")
            .eq("user_id", user.id)
            .single();

        setIsConnected(!!tokenData);

        const { data: fitnessData } = await supabase
            .from("fitness_data")
            .select("*")
            .eq("user_id", user.id)
            .order("date", { ascending: true })
            .gte("date", formatLocalDate(subDays(new Date(), 6)))
            .limit(7);

        if (fitnessData) {
            setData(fitnessData);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchData();

        const onFitnessSynced = () => {
            fetchData();
        };
        window.addEventListener("lifesync:fitness-synced", onFitnessSynced);
        return () => window.removeEventListener("lifesync:fitness-synced", onFitnessSynced);
    }, [fetchData]);

    const handleSync = async () => {
        setSyncing(true);
        try {
            const res = await fetch("/api/cron/sync-fitness", { cache: "no-store" });
            if (!res.ok) {
                throw new Error(`Sync failed with status ${res.status}`);
            }
            await fetchData();
            window.dispatchEvent(new CustomEvent("lifesync:fitness-synced"));
        } catch (error) {
            console.error("Sync failed", error);
        } finally {
            setSyncing(false);
        }
    };

    if (loading) {
        return (
            <div className="py-12 text-center text-sm text-muted-foreground">
                Loading fitness data...
            </div>
        );
    }

    const todayStr = formatLocalDate();
    const today = data.find((d) => d.date === todayStr) || {
        step_count: 0,
        calories_burned: 0,
        distance_meters: 0,
        heart_points: 0,
    };

    return (
        <div className="space-y-4">
            <GoogleFitConnect />

            {!isConnected ? (
                <Card className="border-border/80 bg-card shadow-sm">
                    <CardContent className="py-10 text-center space-y-2">
                        <Activity className="mx-auto h-10 w-10 text-muted-foreground/40" />
                        <p className="text-sm font-medium text-foreground">
                            Google Fit is not connected
                        </p>
                        <p className="text-xs text-muted-foreground max-w-[260px] mx-auto">
                            Connect your Google Fit account above to sync real steps, calories,
                            distance, and heart points.
                        </p>
                    </CardContent>
                </Card>
            ) : (
                <>
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-muted-foreground">
                            Today&apos;s activity
                        </p>
                        <Button
                            variant="outline"
                            size="sm"
                            className="h-9 rounded-xl"
                            onClick={handleSync}
                            disabled={syncing}
                        >
                            <RefreshCw
                                className={`h-3.5 w-3.5 mr-1.5 ${syncing ? "animate-spin" : ""}`}
                            />
                            {syncing ? "Syncing..." : "Sync Now"}
                        </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                        <Card className="border-border/80 bg-card shadow-sm">
                            <CardHeader className="p-3.5 pb-1">
                                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <Footprints className="h-3.5 w-3.5 text-primary" />
                                    Steps
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-3.5 pt-0">
                                <div className="text-2xl font-bold text-foreground tabular-nums">
                                    {today.step_count.toLocaleString()}
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card shadow-sm">
                            <CardHeader className="p-3.5 pb-1">
                                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <Flame className="h-3.5 w-3.5 text-amber-500" />
                                    Calories
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-3.5 pt-0">
                                <div className="text-2xl font-bold text-foreground tabular-nums">
                                    {Math.round(today.calories_burned)}
                                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                                        kcal
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card shadow-sm">
                            <CardHeader className="p-3.5 pb-1">
                                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <MapPin className="h-3.5 w-3.5 text-emerald-500" />
                                    Distance
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-3.5 pt-0">
                                <div className="text-2xl font-bold text-foreground tabular-nums">
                                    {(today.distance_meters / 1000).toFixed(2)}
                                    <span className="ml-1 text-xs font-normal text-muted-foreground">
                                        km
                                    </span>
                                </div>
                            </CardContent>
                        </Card>

                        <Card className="border-border/80 bg-card shadow-sm">
                            <CardHeader className="p-3.5 pb-1">
                                <CardTitle className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                                    <Activity className="h-3.5 w-3.5 text-rose-500" />
                                    Heart Pts
                                </CardTitle>
                            </CardHeader>
                            <CardContent className="p-3.5 pt-0">
                                <div className="text-2xl font-bold text-foreground tabular-nums">
                                    {Math.round(today.heart_points)}
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    <Card className="border-border/80 bg-card shadow-sm">
                        <CardHeader className="p-3.5 pb-2">
                            <CardTitle className="text-sm font-semibold">
                                7-Day Steps History
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-3.5 pt-0">
                            {data.length === 0 ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    No synced fitness records for the past 7 days yet.
                                </div>
                            ) : (
                                <div className="h-[190px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <BarChart data={data}>
                                            <XAxis
                                                dataKey="date"
                                                fontSize={11}
                                                tickLine={false}
                                                axisLine={false}
                                                tickFormatter={(value) =>
                                                    format(parseLocalDate(value), "EEE")
                                                }
                                            />
                                            <Tooltip
                                                contentStyle={{
                                                    borderRadius: "8px",
                                                    border: "1px solid hsl(var(--border))",
                                                    backgroundColor: "hsl(var(--card))",
                                                    color: "hsl(var(--foreground))",
                                                    fontSize: "12px",
                                                }}
                                            />
                                            <Bar
                                                dataKey="step_count"
                                                fill="hsl(var(--primary))"
                                                radius={[4, 4, 0, 0]}
                                            />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </>
            )}
        </div>
    );
}
