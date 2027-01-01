"use client";

import { useEffect, useState, useMemo } from "react";
import { BarChart2, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { format, subDays } from "date-fns";
import {
  WeeklyActivityChart,
  TimeSpentChart,
  WeeklyActivityPoint,
  TimeSpentPoint,
} from "@/components/analytics/charts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { getActivities } from "@/lib/supabase/activities";
import { getDailyLogsWithItems } from "@/lib/supabase/daily-logs";
import { formatLocalDate, parseLocalDate } from "@/lib/utils/date";
import { Activity, DailyLog } from "@/lib/types";

export default function AnalyticsPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);

  useEffect(() => {
    if (!user) return;
    const end = new Date();
    const start = subDays(end, 59);
    Promise.all([
      getActivities(user.id),
      getDailyLogsWithItems(
        user.id,
        formatLocalDate(start),
        formatLocalDate(end)
      ),
    ])
      .then(([actData, logData]) => {
        setActivities(actData);
        setLogs(logData);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const activeCount = useMemo(
    () => activities.filter((a) => a.is_active).length,
    [activities]
  );

  const { weeklyData, timeSpentData, activeDates, completionRate7d, totalDone7d } =
    useMemo(() => {
      const logByDate = new Map<string, DailyLog>();
      logs.forEach((l) => logByDate.set(l.date, l));

      const today = new Date();
      const weekly: WeeklyActivityPoint[] = [];
      const timeSeries: TimeSpentPoint[] = [];
      let done7 = 0;

      for (let i = 6; i >= 0; i--) {
        const d = subDays(today, i);
        const dateStr = formatLocalDate(d);
        const log = logByDate.get(dateStr);
        const doneItems = (log?.items || []).filter((it) => it.status === "done");
        const distinctCompleted = new Set(doneItems.map((it) => it.activity_id))
          .size;
        const minutes = doneItems.reduce(
          (acc, it) => acc + (Number(it.duration_minutes) || 0),
          0
        );

        done7 += distinctCompleted;
        weekly.push({
          date: dateStr,
          day: format(d, "EEE"),
          completed: distinctCompleted,
          total: activeCount,
        });
        timeSeries.push({
          date: dateStr,
          minutes,
        });
      }

      const possible7 = activeCount * 7;
      const rate7 =
        possible7 > 0 ? Math.min(100, Math.round((done7 / possible7) * 100)) : 0;

      const datesWithCheckins = logs
        .filter((l) => (l.items || []).some((it) => it.status === "done"))
        .map((l) => parseLocalDate(l.date));

      return {
        weeklyData: weekly,
        timeSpentData: timeSeries,
        activeDates: datesWithCheckins,
        completionRate7d: rate7,
        totalDone7d: done7,
      };
    }, [logs, activeCount]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-4 p-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" asChild className="-ml-2 h-10 w-10">
          <Link href="/" aria-label="Back to home">
            <ChevronLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
            <BarChart2 className="h-5 w-5 text-primary" />
            Analytics
          </h1>
          <p className="text-xs text-muted-foreground">
            Real check-in trends &amp; activity history
          </p>
        </div>
      </div>

      {/* 7-Day Summary */}
      <div className="grid grid-cols-2 gap-2.5">
        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">7-Day Completion</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {completionRate7d}%
            </p>
          </CardContent>
        </Card>
        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <p className="text-xs text-muted-foreground">7-Day Check-ins</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {totalDone7d}
            </p>
          </CardContent>
        </Card>
      </div>

      <WeeklyActivityChart data={weeklyData} />
      <TimeSpentChart data={timeSpentData} />

      <Card className="border-border/80 bg-card shadow-sm">
        <CardHeader className="p-3.5 pb-2">
          <CardTitle className="text-sm font-semibold">
            Activity Heatmap
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center p-3.5 pt-0">
          {activeDates.length === 0 ? (
            <p className="py-6 text-xs text-muted-foreground">
              Complete a check-in to start building your activity calendar.
            </p>
          ) : (
            <Calendar
              mode="multiple"
              selected={activeDates}
              className="p-0"
              classNames={{
                day_selected:
                  "bg-primary text-primary-foreground hover:bg-primary/90 focus:bg-primary/90",
              }}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
