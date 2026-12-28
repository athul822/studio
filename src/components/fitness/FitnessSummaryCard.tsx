"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Footprints, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatLocalDate } from "@/lib/utils/date";

export function FitnessSummaryCard() {
    const [steps, setSteps] = useState(0);
    const [calories, setCalories] = useState(0);
    const [isConnected, setIsConnected] = useState(false);
    const supabase = createClient();

    useEffect(() => {
        const fetchData = async () => {
            const { data: { user } } = await supabase.auth.getUser();
            if (!user) return;

            // Check connection first
            const { data: tokenData } = await supabase
                .from('google_fit_tokens')
                .select('user_id')
                .eq('user_id', user.id)
                .single();

            if (!tokenData) {
                setIsConnected(false);
                return;
            }
            setIsConnected(true);

            const today = formatLocalDate();
            const { data } = await supabase
                .from('fitness_data')
                .select('step_count, calories_burned')
                .eq('user_id', user.id)
                .eq('date', today)
                .single();

            if (data) {
                setSteps(data.step_count || 0);
                setCalories(Math.round(data.calories_burned || 0));
            }
        };

        fetchData();
    }, []);

    if (!isConnected) return null;

    return (
        <Card className="border-none shadow-sm bg-gradient-to-br from-indigo-500 to-purple-600 text-white overflow-hidden relative group">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[10px] font-bold text-indigo-100 uppercase tracking-wider">Fitness</CardTitle>
                <Activity className="h-4 w-4 text-indigo-200" />
            </CardHeader>
            <CardContent>
                <div className="flex gap-4">
                    <div>
                        <div className="text-2xl font-black">{steps.toLocaleString()}</div>
                        <p className="text-[10px] text-indigo-200 font-medium">Steps</p>
                    </div>
                    <div>
                        <div className="text-2xl font-black">{calories}</div>
                        <p className="text-[10px] text-indigo-200 font-medium">Kcal</p>
                    </div>
                </div>

                <Link href="/fitness" className="text-[10px] font-bold text-white/90 mt-4 flex items-center gap-1 uppercase tracking-widest hover:underline">
                    View Details <ChevronRight className="h-3 w-3" />
                </Link>
            </CardContent>
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                <Footprints className="h-24 w-24" />
            </div>
        </Card>
    );
}
