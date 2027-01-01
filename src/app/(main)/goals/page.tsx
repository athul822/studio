"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { PlusCircle, Target, Pencil, Trash2, RefreshCw } from "lucide-react";
import { differenceInDays, format } from "date-fns";
import { parseLocalDate } from "@/lib/utils/date";
import { Badge } from "@/components/ui/badge";
import { goalsService } from "@/lib/supabase/goals";
import { Goal } from "@/lib/types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { GoalForm } from "@/components/goals/goal-form";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function GoalsPage() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());

  const fetchGoals = async () => {
    try {
      const data = await goalsService.getGoals();
      setGoals(data);
    } catch (error) {
      console.error("Error fetching goals:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGoals();
  }, []);

  const years = Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i);

  const filteredGoals = goals.filter((goal) => {
    if (!goal.start_date && !goal.end_date) return true; // Show flexible goals always? Or just current?

    const startYear = goal.start_date ? parseLocalDate(goal.start_date).getFullYear() : null;
    const endYear = goal.end_date ? parseLocalDate(goal.end_date).getFullYear() : null;

    if (startYear === selectedYear || endYear === selectedYear) return true;
    if (startYear && endYear && selectedYear >= startYear && selectedYear <= endYear) return true;

    return false;
  });

  const handleDelete = async () => {
    if (!deletingGoalId) return;
    try {
      await goalsService.deleteGoal(deletingGoalId);
      setGoals(goals.filter((g) => g.id !== deletingGoalId));
      setDeletingGoalId(null);
    } catch (error) {
      console.error("Error deleting goal:", error);
      alert("Failed to delete goal");
    }
  };

  const handleRefresh = async (goal: Goal) => {
    setRefreshingId(goal.id);
    try {
      if (goal.connection_type === "activity" && goal.connection_id) {
        await goalsService.refreshGoalFromActivity(goal.id, goal.connection_id);
      } else if (goal.connection_type === "book_count" || goal.connection_type === "book_pages") {
        await goalsService.refreshGoalFromBooks(goal.id, goal.connection_type);
      }
      await fetchGoals();
    } catch (error) {
      console.error("Error refreshing goal:", error);
    } finally {
      setRefreshingId(null);
    }
  };

  const getStatusVariant = (status: string) => {
    switch (status) {
      case "active":
        return "default";
      case "done":
        return "secondary";
      case "paused":
        return "outline";
      case "archived":
        return "destructive";
      default:
        return "default";
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="p-4 space-y-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Goals
            </h1>
            <p className="text-xs text-muted-foreground">
              Track milestones & yearly targets
            </p>
          </div>
          <Dialog
            open={isDialogOpen}
            onOpenChange={(open) => {
              setIsDialogOpen(open);
              if (!open) setEditingGoal(null);
            }}
          >
            <DialogTrigger asChild>
              <Button size="sm" className="h-10 rounded-xl px-3 font-medium">
                <PlusCircle className="mr-1.5 h-4 w-4" />
                New Goal
              </Button>
            </DialogTrigger>
            <DialogContent className="w-[calc(100vw-2rem)] max-w-[425px] rounded-2xl">
              <DialogHeader>
                <DialogTitle>
                  {editingGoal ? "Edit Goal" : "Create New Goal"}
                </DialogTitle>
              </DialogHeader>
              <GoalForm
                goal={editingGoal || undefined}
                onSuccess={() => {
                  setIsDialogOpen(false);
                  setEditingGoal(null);
                  fetchGoals();
                }}
                onCancel={() => {
                  setIsDialogOpen(false);
                  setEditingGoal(null);
                }}
              />
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-hide">
          {years.map((year) => (
            <button
              key={year}
              type="button"
              onClick={() => setSelectedYear(year)}
              className={`min-h-[36px] shrink-0 rounded-full px-3.5 py-1 text-xs font-medium transition-colors ${
                selectedYear === year
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-border/80 bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              {year}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4">
        {filteredGoals.length === 0 ? (
          <div className="text-center py-10 text-muted-foreground">
            <Target className="h-12 w-12 mx-auto mb-4 opacity-20" />
            <p>No goals found for {selectedYear}.</p>
          </div>
        ) : (
          filteredGoals.map((goal) => {
            const progress = Math.min(
              (goal.current_value / goal.target_value) * 100,
              100
            );
            const daysLeft = goal.end_date
              ? differenceInDays(parseLocalDate(goal.end_date), new Date())
              : null;

            return (
              <Card key={goal.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{goal.name}</CardTitle>
                      <CardDescription className="pt-1">
                        {goal.description}
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge
                        variant={getStatusVariant(goal.status)}
                        className="capitalize"
                      >
                        {goal.status}
                      </Badge>
                      <div className="flex items-center gap-1">
                        {goal.connection_type !== "manual" && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => handleRefresh(goal)}
                            disabled={refreshingId === goal.id}
                          >
                            <RefreshCw className={`h-4 w-4 ${refreshingId === goal.id ? 'animate-spin' : ''}`} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => {
                            setEditingGoal(goal);
                            setIsDialogOpen(true);
                          }}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-destructive hover:text-destructive"
                          onClick={() => setDeletingGoalId(goal.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pb-3">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-medium">
                      <span className="text-muted-foreground">
                        {goal.connection_type.replace("_", " ")}
                      </span>
                      <span>{Math.round(progress)}%</span>
                    </div>
                    <Progress value={progress} className="h-2" />
                  </div>
                </CardContent>
                <CardFooter className="text-xs text-muted-foreground justify-between bg-muted/30 py-2">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                      {Number(goal.current_value).toLocaleString()}
                    </span>
                    <span>/</span>
                    <span>{Number(goal.target_value).toLocaleString()}</span>
                    {goal.connection_type === 'activity' && <Badge variant="outline" className="text-[10px] py-0 h-4">Auto</Badge>}
                  </div>
                  <div className="flex items-center gap-3">
                    {goal.start_date && (
                      <span>From {format(parseLocalDate(goal.start_date), "MMM d, yyyy")}</span>
                    )}
                    {daysLeft !== null && (
                      <span className={daysLeft < 0 ? "text-destructive font-semibold" : ""}>
                        {daysLeft >= 0
                          ? `${daysLeft} days left`
                          : `${Math.abs(daysLeft)} days overdue`}
                      </span>
                    )}
                  </div>
                </CardFooter>
              </Card>
            );
          })
        )}
      </div>

      <AlertDialog
        open={!!deletingGoalId}
        onOpenChange={(open) => !open && setDeletingGoalId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your
              goal and all associated progress data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
