"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
    CheckCircle,
    TrendingUp,
    ListTodo,
    BookOpen,
    Calendar,
    ChevronRight,
    Wallet,
    ArrowUpRight,
    ArrowDownRight,
} from "lucide-react";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { format, getDayOfYear, isLeapYear, differenceInDays } from "date-fns";
import { useEffect, useState, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { getActivities } from "@/lib/supabase/activities";
import { goalsService } from "@/lib/supabase/goals";
import { getDailyLog, getRecentLogs } from "@/lib/supabase/daily-logs";
import { getMoneySources, getTransactions } from "@/lib/supabase/money";
import { calculateNetWorth } from "@/lib/utils/money";
import { formatLocalDate, formatLocalMonth, parseLocalDate } from "@/lib/utils/date";
import { Activity, Goal, DailyLog, DailyLogItem, MoneySource, Transaction } from "@/lib/types";

const DaysLeftCard = () => {
    const now = new Date();
    const daysInYear = isLeapYear(now) ? 366 : 365;
    const dayNumber = getDayOfYear(now);
    const daysLeft = daysInYear - dayNumber;

    return (
        <Card className="bg-primary text-primary-foreground border-none shadow-lg overflow-hidden relative">
            <CardHeader className="flex flex-row items-center justify-between pb-2 relative z-10">
                <CardTitle className="text-sm font-medium opacity-90">
                    {format(now, "eeee, MMMM d")}
                </CardTitle>
                <Calendar className="h-4 w-4 opacity-70" />
            </CardHeader>
            <CardContent className="relative z-10">
                <div className="text-5xl font-black">{daysLeft}</div>
                <p className="text-xs opacity-70 mt-1 font-medium">days left in {now.getFullYear()}</p>
            </CardContent>
            <div className="absolute -bottom-6 -right-6 h-32 w-32 bg-white/10 rounded-full blur-2xl" />
        </Card>
    );
};

const MoneySnapshotCard = ({ sources, transactions }: { sources: MoneySource[], transactions: Transaction[] }) => {
    const netWorth = calculateNetWorth(sources);
    const currentMonth = formatLocalMonth();

    const monthlyIncome = transactions
        .filter(t => t.type === 'income' && t.transaction_date.startsWith(currentMonth))
        .reduce((acc, t) => acc + Number(t.amount), 0);

    const monthlyExpense = transactions
        .filter(t => t.type === 'expense' && t.transaction_date.startsWith(currentMonth))
        .reduce((acc, t) => acc + Number(t.amount), 0);

    return (
        <Card className="border-none shadow-sm bg-gradient-to-br from-indigo-50 to-white overflow-hidden relative group">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-bold text-slate-500 uppercase tracking-wider">Net Worth</CardTitle>
                <Wallet className="h-4 w-4 text-indigo-500" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-black text-slate-900">₹{netWorth.toLocaleString()}</div>
                <div className="flex gap-4 mt-3">
                    <div className="flex items-center gap-1.5">
                        <div className="p-1 bg-emerald-100 rounded-full">
                            <ArrowUpRight className="h-3 w-3 text-emerald-600" />
                        </div>
                        <span className="text-[10px] font-bold text-emerald-600">₹{monthlyIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <div className="p-1 bg-rose-100 rounded-full">
                            <ArrowDownRight className="h-3 w-3 text-rose-600" />
                        </div>
                        <span className="text-[10px] font-bold text-rose-600">₹{monthlyExpense.toLocaleString()}</span>
                    </div>
                </div>
                <Link href="/money" className="text-[10px] font-bold text-indigo-600 mt-4 flex items-center gap-1 uppercase tracking-widest hover:underline">
                    Money Dashboard <ChevronRight className="h-3 w-3" />
                </Link>
            </CardContent>
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:scale-110 transition-transform">
                <TrendingUp className="h-24 w-24 text-indigo-900" />
            </div>
        </Card>
    );
};

const SummaryCard = ({ completedItems, totalActivities }: { completedItems: DailyLogItem[], totalActivities: number }) => {
    const completed = completedItems.filter(i => i.status === 'done').length;

    return (
        <Card className="border-none shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Today</CardTitle>
                <ListTodo className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-black text-slate-900">{completed}/{totalActivities}</div>
                <p className="text-[10px] text-slate-500 font-medium">activities done</p>
                <Progress value={totalActivities > 0 ? (completed / totalActivities) * 100 : 0} className="h-1 mt-3" />
            </CardContent>
        </Card>
    );
};

const StreakCard = () => {
    // This would ideally be calculated from daily logs
    const streak = 0;
    return (
        <Card className="border-none shadow-sm h-full">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Streak</CardTitle>
                <TrendingUp className="h-4 w-4 text-slate-400" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-black text-slate-900">{streak} days</div>
                <p className="text-[10px] text-slate-500 font-medium">Keep it going!</p>
            </CardContent>
        </Card>
    )
}

import { FitnessSummaryCard } from "@/components/fitness/FitnessSummaryCard";

const GoalsCard = ({ goals }: { goals: Goal[] }) => {
    const activeGoals = goals.filter(g => g.status === 'active').slice(0, 3);

    return (
        <Card className="border-none shadow-sm">
            <CardHeader>
                <CardTitle className="text-lg font-bold">Active Goals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {activeGoals.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">No active goals found.</p>
                ) : (
                    activeGoals.map(goal => {
                        const progress = (goal.current_value / goal.target_value) * 100;
                        const daysLeft = goal.end_date ? differenceInDays(parseLocalDate(goal.end_date), new Date()) : null;
                        return (
                            <div key={goal.id} className="space-y-1.5">
                                <div className="flex justify-between text-xs mb-1">
                                    <span className="font-bold text-slate-700">{goal.name}</span>
                                    <span className="text-slate-400 font-medium">{daysLeft !== null && daysLeft > 0 ? `${daysLeft}d left` : ''}</span>
                                </div>
                                <Progress value={progress} className="h-1.5" />
                                <div className="flex justify-between items-center mt-1">
                                    <span className="text-[8px] font-black uppercase text-slate-400 tracking-tighter">
                                        TARGET: {goal.target_value}
                                    </span>
                                    <span className="text-[8px] font-black uppercase text-indigo-600 tracking-tighter">
                                        {Math.round(progress)}%
                                    </span>
                                </div>
                            </div>
                        );
                    })
                )}
                <Link href="/goals" className="text-xs font-bold text-primary hover:underline flex items-center pt-2">
                    Manage all goals <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
            </CardContent>
        </Card>
    );
};

const DiaryPreview = ({ logs }: { logs: DailyLog[] }) => {
    return (
        <Card className="border-none shadow-sm">
            <CardHeader>
                <CardTitle className="text-lg font-bold">Recent Diary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {logs.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-4">No reflections recorded yet.</p>
                ) : (
                    logs.map(log => (
                        <div key={log.id} className="flex items-start gap-4 p-3 rounded-2xl bg-slate-50/50 border border-slate-100/50">
                            <div className="flex-shrink-0 flex flex-col items-center justify-center h-10 w-10 rounded-xl bg-white shadow-sm border border-slate-100">
                                <span className="text-xs font-black text-slate-900">{format(parseLocalDate(log.date), 'd')}</span>
                                <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter -mt-1">{format(parseLocalDate(log.date), 'MMM')}</span>
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed italic">"{log.reflection}"</p>
                            </div>
                        </div>
                    ))
                )}
                <Link href="/analytics" className="text-xs font-bold text-primary hover:underline flex items-center pt-2">
                    Analytics & History <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
            </CardContent>
        </Card>
    );
}

export default function DashboardPage() {
    const { user } = useAuth();
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState({
        activities: [] as Activity[],
        todayItems: [] as DailyLogItem[],
        goals: [] as Goal[],
        recentLogs: [] as DailyLog[],
        sources: [] as MoneySource[],
        transactions: [] as Transaction[]
    });

    const fetchData = useCallback(async () => {
        if (!user) return;
        try {
            const today = formatLocalDate();
            const [activities, todayLog, goals, logs, sources, transactions] = await Promise.all([
                getActivities(user.id),
                getDailyLog(user.id, today),
                goalsService.getGoals(),
                getRecentLogs(user.id, 3),
                getMoneySources(user.id),
                getTransactions(user.id, 50)
            ]);

            setData({
                activities,
                todayItems: todayLog.items,
                goals,
                recentLogs: logs,
                sources,
                transactions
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

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
        );
    }

    return (
        <div className="p-4 space-y-4 bg-slate-50 min-h-screen pb-20">
            <DaysLeftCard />

            <MoneySnapshotCard sources={data.sources} transactions={data.transactions} />
            <FitnessSummaryCard />

            <div className="grid grid-cols-2 gap-4">
                <SummaryCard
                    completedItems={data.todayItems}
                    totalActivities={data.activities.filter(a => a.is_active).length}
                />
                <StreakCard />
            </div>

            <div className="text-center py-4">
                <Button asChild size="lg" className="rounded-2xl shadow-xl bg-slate-900 hover:bg-slate-800 h-14 px-10 text-base font-bold gap-3">
                    <Link href="/check-in">
                        <CheckCircle className="h-5 w-5" />
                        Today's Check-in
                    </Link>
                </Button>
            </div>

            <GoalsCard goals={data.goals} />
            <DiaryPreview logs={data.recentLogs} />
        </div>
    );
}
