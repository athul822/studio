"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, ChevronRight, Footprints, Flame } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatLocalDate } from "@/lib/utils/date";

export function FitnessSummaryCard() {
  const [steps, setSteps] = useState<number | null>(null);
  const [calories, setCalories] = useState<number | null>(null);
  const [isConnected, setIsConnected] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createClient();
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data: tokenData } = await supabase
        .from("google_fit_tokens")
        .select("user_id")
        .eq("user_id", user.id)
        .single();

      if (!tokenData) {
        setIsConnected(false);
        return;
      }
      setIsConnected(true);

      const today = formatLocalDate();
      const { data } = await supabase
        .from("fitness_data")
        .select("step_count, calories_burned")
        .eq("user_id", user.id)
        .eq("date", today)
        .single();

      if (data) {
        setSteps(data.step_count ?? 0);
        setCalories(Math.round(data.calories_burned ?? 0));
      } else {
        setSteps(0);
        setCalories(0);
      }
    };

    fetchData();

    const onFitnessSynced = () => {
      fetchData();
    };
    window.addEventListener("lifesync:fitness-synced", onFitnessSynced);
    return () => window.removeEventListener("lifesync:fitness-synced", onFitnessSynced);
  }, []);

  return (
    <Card className="border-border/80 bg-card shadow-sm h-full flex flex-col justify-between">
      <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-1.5">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Fitness
        </CardTitle>
        <Activity className="h-4 w-4 text-primary" />
      </CardHeader>
      <CardContent className="p-3.5 pt-1 flex-1 flex flex-col justify-between gap-2">
        {isConnected === null ? (
          <div className="h-10 animate-pulse rounded bg-muted/60" />
        ) : !isConnected ? (
          <div className="space-y-1">
            <p className="text-xs font-medium text-foreground">Not connected</p>
            <p className="text-[11px] text-muted-foreground">
              Link Google Fit to sync steps
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Footprints className="h-3 w-3 text-primary" />
                <span>Steps</span>
              </div>
              <div className="text-lg font-bold text-foreground tabular-nums">
                {(steps ?? 0).toLocaleString()}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                <Flame className="h-3 w-3 text-amber-500" />
                <span>Kcal</span>
              </div>
              <div className="text-lg font-bold text-foreground tabular-nums">
                {calories ?? 0}
              </div>
            </div>
          </div>
        )}

        <Link
          href={isConnected ? "/fitness" : "/settings"}
          className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
        >
          {isConnected ? "View fitness" : "Connect Google Fit"}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </CardContent>
    </Card>
  );
}
