import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { mockActivities, mockGoals, mockDailyLogs } from "@/lib/data";
import {
  CheckCircle,
  TrendingUp,
  ListTodo,
  BookOpen,
  Calendar,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { Progress } from "@/components/ui/progress";
import { format, differenceInDays, getDayOfYear, isLeapYear } from "date-fns";

const DaysLeftCard = () => {
    const now = new Date();
    const daysInYear = isLeapYear(now) ? 366 : 365;
    const dayNumber = getDayOfYear(now);
    const daysLeft = daysInYear - dayNumber;

    return (
        <Card className="bg-primary text-primary-foreground">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                    {format(now, "eeee, MMMM d")}
                </CardTitle>
                <Calendar className="h-4 w-4 text-primary-foreground/70" />
            </CardHeader>
            <CardContent>
                <div className="text-4xl font-bold">{daysLeft}</div>
                <p className="text-xs text-primary-foreground/70">days left in {now.getFullYear()}</p>
            </CardContent>
        </Card>
    );
};

const SummaryCard = () => {
    const completed = mockDailyLogs[0]?.items.filter(i => i.status === 'done').length ?? 0;
    const total = mockActivities.filter(a => a.is_active).length;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Today's Summary</CardTitle>
                <ListTodo className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{completed}/{total}</div>
                <p className="text-xs text-muted-foreground">activities completed</p>
            </CardContent>
        </Card>
    );
};

const StreakCard = () => {
    const streak = 12; // Mock data
    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">Workout Streak</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{streak} days</div>
                <p className="text-xs text-muted-foreground">Current consistency streak</p>
            </CardContent>
        </Card>
    )
}

const GoalsCard = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Active Goals</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockGoals.filter(g => g.status === 'active').slice(0, 2).map(goal => {
                    const progress = (goal.current_value / goal.target_value) * 100;
                    const daysLeft = goal.end_date ? differenceInDays(new Date(goal.end_date), new Date()) : null;
                    return (
                        <div key={goal.id}>
                            <div className="flex justify-between text-sm mb-1">
                                <span className="font-medium">{goal.name}</span>
                                <span className="text-muted-foreground">{daysLeft !== null ? `${daysLeft} days left` : ''}</span>
                            </div>
                            <Progress value={progress} />
                        </div>
                    );
                })}
                 <Link href="/goals" className="text-sm text-primary hover:underline flex items-center">
                    View all goals <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
            </CardContent>
        </Card>
    );
};

const DiaryPreview = () => {
    return (
        <Card>
            <CardHeader>
                <CardTitle>Recent Diary Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
                {mockDailyLogs.slice(0, 3).map(log => (
                    <div key={log.id} className="flex items-start gap-4">
                        <div className="flex-shrink-0 flex flex-col items-center justify-center h-12 w-12 rounded-lg bg-muted">
                            <span className="text-sm font-bold">{format(new Date(log.date), 'd')}</span>
                            <span className="text-xs text-muted-foreground -mt-1">{format(new Date(log.date), 'MMM')}</span>
                        </div>
                        <div>
                             <p className="text-sm text-muted-foreground line-clamp-2">{log.reflection}</p>
                        </div>
                    </div>
                ))}
                <Link href="/analytics" className="text-sm text-primary hover:underline flex items-center">
                    View diary & analytics <ChevronRight className="h-4 w-4 ml-1" />
                </Link>
            </CardContent>
        </Card>
    );
}

export default function DashboardPage() {
  return (
    <div className="p-4 space-y-4">
        <DaysLeftCard />
        
        <div className="grid grid-cols-2 gap-4">
            <SummaryCard />
            <StreakCard />
        </div>
        
        <div className="text-center my-6">
            <Button asChild size="lg" className="rounded-full shadow-lg">
                <Link href="/check-in">Check-in Now</Link>
            </Button>
        </div>

        <GoalsCard />
        <DiaryPreview />
    </div>
  );
}
