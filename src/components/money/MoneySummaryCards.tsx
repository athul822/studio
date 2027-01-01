"use client";

import { Card, CardContent } from "@/components/ui/card";
import {
  Landmark,
  ArrowUpRight,
  ArrowDownLeft,
  Wallet,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { format, addMonths, subMonths } from "date-fns";
import { Button } from "@/components/ui/button";

export function MoneySummaryCards({
  netWorth = 0,
  monthlyIncome = 0,
  monthlyExpense = 0,
  selectedMonth,
  onMonthChange,
}: {
  netWorth?: number;
  monthlyIncome?: number;
  monthlyExpense?: number;
  selectedMonth?: Date;
  onMonthChange?: (date: Date) => void;
}) {
  const monthlyBalance = monthlyIncome - monthlyExpense;

  const handlePrevMonth = () => {
    if (selectedMonth && onMonthChange) {
      onMonthChange(subMonths(selectedMonth, 1));
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth && onMonthChange) {
      onMonthChange(addMonths(selectedMonth, 1));
    }
  };

  return (
    <div className="space-y-2.5">
      {selectedMonth && onMonthChange && (
        <div className="flex items-center justify-between rounded-xl border border-border/80 bg-card px-3 py-1.5">
          <span className="text-xs font-medium text-muted-foreground">
            Monthly Summary
          </span>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handlePrevMonth}
              aria-label="Previous month"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="w-20 text-center text-xs font-semibold text-foreground">
              {format(selectedMonth, "MMM yyyy")}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={handleNextMonth}
              aria-label="Next month"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Net Worth</span>
              <Landmark className="h-3.5 w-3.5 text-primary" />
            </div>
            <div className="mt-1 text-lg font-bold text-foreground tabular-nums">
              ₹{netWorth.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Balance</span>
              <Wallet className="h-3.5 w-3.5 text-primary" />
            </div>
            <div
              className={`mt-1 text-lg font-bold tabular-nums ${
                monthlyBalance >= 0
                  ? "text-foreground"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {monthlyBalance >= 0 ? "" : "-"}₹
              {Math.abs(monthlyBalance).toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Income</span>
              <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div className="mt-1 text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              +₹{monthlyIncome.toLocaleString()}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/80 bg-card shadow-sm">
          <CardContent className="p-3.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Expenses</span>
              <ArrowDownLeft className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
            </div>
            <div className="mt-1 text-lg font-bold text-rose-600 dark:text-rose-400 tabular-nums">
              -₹{monthlyExpense.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
