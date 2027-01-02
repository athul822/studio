"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  CheckCircle2,
  Circle,
  ChevronRight,
  Settings,
  Target,
  IndianRupee,
  CalendarClock,
  ArrowUpRight,
  ArrowDownRight,
  ArrowLeftRight,
} from "lucide-react";
import Link from "next/link";
import { format, differenceInDays } from "date-fns";
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getActivities } from "@/lib/supabase/activities";
import { goalsService } from "@/lib/supabase/goals";
import { getDailyLog } from "@/lib/supabase/daily-logs";
import { getFilteredTransactions, getTransactions } from "@/lib/supabase/money";
import { formatLocalDate, formatLocalMonth, parseLocalDate } from "@/lib/utils/date";
import { Activity, Goal, DailyLogItem, Transaction } from "@/lib/types";
import { FitnessSummaryCard } from "@/components/fitness/FitnessSummaryCard";

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    activities: [] as Activity[],
    todayItems: [] as DailyLogItem[],
    goals: [] as Goal[],
    monthTransactions: [] as Transaction[],
    recentTransactions: [] as Transaction[],
  });

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const today = formatLocalDate();
      const currentMonth = formatLocalMonth();
      const [activities, todayLog, goals, monthTransactions, recentTransactions] =
        await Promise.all([
          getActivities(user.id),
          getDailyLog(user.id, today),
          goalsService.getGoals(),
          getFilteredTransactions(user.id, { monthYear: currentMonth }),
          getTransactions(user.id, 5),
        ]);

      setData({
        activities,
        todayItems: todayLog.items,
        goals,
        monthTransactions,
        recentTransactions,
      });
    } catch (error) {
      console.error("Error fetching dashboard data:", error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const onRefresh = () => {
      fetchData();
    };
    window.addEventListener("lifesync:transaction-saved", onRefresh);
    window.addEventListener("lifesync:checkin-saved", onRefresh);
    window.addEventListener("lifesync:app-resumed", onRefresh);
    return () => {
      window.removeEventListener("lifesync:transaction-saved", onRefresh);
      window.removeEventListener("lifesync:checkin-saved", onRefresh);
      window.removeEventListener("lifesync:app-resumed", onRefresh);
    };
  }, [fetchData]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  const now = new Date();
  const activeActivities = data.activities.filter((a) => a.is_active);
  const completedActivityIds = new Set(
    data.todayItems.filter((i) => i.status === "done").map((i) => i.activity_id)
  );
  const completedCount = activeActivities.filter((a) =>
    completedActivityIds.has(a.id)
  ).length;
  const totalCount = activeActivities.length;
  const checkInPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const monthlyIncome = data.monthTransactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthlyExpense = data.monthTransactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthlyBalance = monthlyIncome - monthlyExpense;

  const activeGoals = data.goals.filter((g) => g.status === "active");
  const upcomingMilestones = activeGoals
    .filter((g) => {
      if (!g.end_date) return false;
      const days = differenceInDays(parseLocalDate(g.end_date), now);
      return days >= 0 && days <= 30;
    })
    .sort(
      (a, b) =>
        parseLocalDate(a.end_date!).getTime() - parseLocalDate(b.end_date!).getTime()
    )
    .slice(0, 3);

  const firstName = user?.name?.split(" ")[0];

  return (
    <div className="space-y-4 p-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight text-foreground">
            {getGreeting()}
            {firstName ? `, ${firstName}` : ""}
          </h1>
          <p className="text-xs text-muted-foreground">
            {format(now, "EEEE, MMMM d")}
          </p>
        </div>
        <Link
          href="/settings"
          aria-label="Open settings"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border/80 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <Settings className="h-4 w-4" />
        </Link>
      </div>

      {/* 2-Column Summary Grid */}
      <div className="grid grid-cols-2 gap-3">
        {/* Today's Check-in */}
        <Card className="border-border/80 bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-1.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Check-in
            </CardTitle>
            <CheckCircle2 className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="p-3.5 pt-1 flex-1 flex flex-col justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-foreground tabular-nums">
                  {completedCount}
                </span>
                <span className="text-xs text-muted-foreground">
                  / {totalCount} done
                </span>
              </div>
              <Progress value={checkInPercent} className="mt-2 h-1.5" />
            </div>
            <Link
              href="/check-in"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
            >
              {completedCount === 0 ? "Start check-in" : "Continue check-in"}
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Money Overview */}
        <Card className="border-border/80 bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-1.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              This Month
            </CardTitle>
            <IndianRupee className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="p-3.5 pt-1 flex-1 flex flex-col justify-between gap-2">
            <div className="space-y-1">
              <div
                className={`text-lg font-bold tabular-nums ${
                  monthlyBalance >= 0 ? "text-foreground" : "text-destructive"
                }`}
              >
                {monthlyBalance >= 0 ? "" : "-"}₹
                {Math.abs(monthlyBalance).toLocaleString()}
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  +₹{monthlyIncome.toLocaleString()}
                </span>
                <span className="text-rose-600 dark:text-rose-400 font-medium">
                  -₹{monthlyExpense.toLocaleString()}
                </span>
              </div>
            </div>
            <Link
              href="/money"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
            >
              Money Tracker
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Goals */}
        <Card className="border-border/80 bg-card shadow-sm flex flex-col justify-between">
          <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-1.5">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Goals
            </CardTitle>
            <Target className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent className="p-3.5 pt-1 flex-1 flex flex-col justify-between gap-2">
            {activeGoals.length === 0 ? (
              <p className="text-xs text-muted-foreground">No active goals</p>
            ) : (
              <div className="space-y-2">
                {activeGoals.slice(0, 2).map((goal) => {
                  const pct =
                    goal.target_value > 0
                      ? Math.min(100, Math.round((goal.current_value / goal.target_value) * 100))
                      : 0;
                  return (
                    <div key={goal.id} className="space-y-1">
                      <div className="flex items-center justify-between gap-1 text-xs">
                        <span className="truncate font-medium text-foreground">
                          {goal.name}
                        </span>
                        <span className="shrink-0 text-[11px] font-semibold text-primary tabular-nums">
                          {pct}%
                        </span>
                      </div>
                      <Progress value={pct} className="h-1" />
                    </div>
                  );
                })}
              </div>
            )}
            <Link
              href="/goals"
              className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline pt-1"
            >
              View goals ({activeGoals.length})
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </CardContent>
        </Card>

        {/* Fitness */}
        <FitnessSummaryCard />
      </div>

      {/* Today's Activities */}
      <Card className="border-border/80 bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            Today&apos;s Activities
          </CardTitle>
          <Link
            href="/check-in"
            className="text-xs font-medium text-primary hover:underline"
          >
            Update
          </Link>
        </CardHeader>
        <CardContent className="p-3.5 pt-0">
          {activeActivities.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No active activities yet. Add them in Settings.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {activeActivities.map((activity) => {
                const isDone = completedActivityIds.has(activity.id);
                return (
                  <Link
                    key={activity.id}
                    href="/check-in"
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                      isDone
                        ? "border-primary/30 bg-primary/10 text-primary"
                        : "border-border bg-muted/40 text-muted-foreground"
                    }`}
                  >
                    {isDone ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Circle className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate max-w-[140px]">{activity.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card className="border-border/80 bg-card shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-2">
          <CardTitle className="text-sm font-semibold text-foreground">
            Recent Transactions
          </CardTitle>
          <Link
            href="/money"
            className="text-xs font-medium text-primary hover:underline"
          >
            See all
          </Link>
        </CardHeader>
        <CardContent className="p-3.5 pt-0">
          {data.recentTransactions.length === 0 ? (
            <p className="py-2 text-xs text-muted-foreground">
              No transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-border/60">
              {data.recentTransactions.map((tx) => (
                <div
                  key={tx.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-1"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                        tx.type === "income"
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : tx.type === "expense"
                          ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {tx.type === "income" ? (
                        <ArrowUpRight className="h-4 w-4" />
                      ) : tx.type === "expense" ? (
                        <ArrowDownRight className="h-4 w-4" />
                      ) : (
                        <ArrowLeftRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-foreground">
                        {tx.description || tx.category}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {tx.category} • {format(parseLocalDate(tx.transaction_date), "MMM d")}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-sm font-semibold tabular-nums ${
                      tx.type === "income"
                        ? "text-emerald-600 dark:text-emerald-400"
                        : tx.type === "expense"
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-foreground"
                    }`}
                  >
                    {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                    ₹{Number(tx.amount).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upcoming Milestones (only when actual data exists) */}
      {upcomingMilestones.length > 0 && (
        <Card className="border-border/80 bg-card shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between p-3.5 pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold text-foreground">
              <CalendarClock className="h-4 w-4 text-primary" />
              Upcoming Milestones
            </CardTitle>
            <Link
              href="/goals"
              className="text-xs font-medium text-primary hover:underline"
            >
              Goals
            </Link>
          </CardHeader>
          <CardContent className="divide-y divide-border/60 p-3.5 pt-0">
            {upcomingMilestones.map((goal) => {
              const daysLeft = differenceInDays(parseLocalDate(goal.end_date!), now);
              return (
                <div
                  key={goal.id}
                  className="flex items-center justify-between gap-3 py-2 first:pt-1 last:pb-1"
                >
                  <span className="truncate text-sm font-medium text-foreground">
                    {goal.name}
                  </span>
                  <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {daysLeft === 0 ? "Due today" : `${daysLeft}d left`}
                  </span>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
