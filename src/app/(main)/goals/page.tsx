import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { mockGoals } from "@/lib/data";
import { PlusCircle, Target } from "lucide-react";
import { differenceInDays } from "date-fns";
import { Badge } from "@/components/ui/badge";

export default function GoalsPage() {
  return (
    <div className="p-4 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold font-headline flex items-center gap-2">
            <Target className="h-6 w-6 text-primary"/>
            Goals
        </h1>
        <Button size="sm">
            <PlusCircle className="mr-2 h-4 w-4"/>
            New Goal
        </Button>
      </div>

      {mockGoals.map(goal => {
        const progress = Math.min((goal.current_value / goal.target_value) * 100, 100);
        const daysLeft = goal.end_date ? differenceInDays(new Date(goal.end_date), new Date()) : null;

        const getStatusVariant = (status: string) => {
            switch(status) {
                case 'active': return 'default';
                case 'done': return 'secondary';
                case 'paused': return 'outline';
                case 'archived': return 'destructive';
                default: return 'default';
            }
        }

        return (
            <Card key={goal.id}>
                <CardHeader>
                    <div className="flex items-start justify-between">
                        <CardTitle>{goal.name}</CardTitle>
                        <Badge variant={getStatusVariant(goal.status)} className="capitalize">{goal.status}</Badge>
                    </div>
                    <CardDescription className="pt-1">{goal.description}</CardDescription>
                </CardHeader>
                <CardContent>
                     <div className="space-y-1">
                        <div className="flex justify-between text-sm font-medium">
                            <span>Progress</span>
                            <span>{Math.round(progress)}%</span>
                        </div>
                        <Progress value={progress} />
                     </div>
                </CardContent>
                <CardFooter className="text-xs text-muted-foreground justify-between">
                    <span>{goal.current_value.toLocaleString()} / {goal.target_value.toLocaleString()}</span>
                    {daysLeft !== null && <span>{daysLeft >= 0 ? `${daysLeft} days left` : `${Math.abs(daysLeft)} days overdue`}</span>}
                </CardFooter>
            </Card>
        )
      })}
    </div>
  );
}
