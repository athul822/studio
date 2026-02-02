'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Wallet, ArrowUpRight, ArrowDownLeft, Landmark, ChevronLeft, ChevronRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { format, addMonths, subMonths } from "date-fns";
import { Button } from "@/components/ui/button";

export function MoneySummaryCards({
    netWorth = 0,
    monthlyIncome = 0,
    monthlyExpense = 0,
    selectedMonth,
    onMonthChange
}: {
    netWorth?: number;
    monthlyIncome?: number;
    monthlyExpense?: number;
    selectedMonth?: Date;
    onMonthChange?: (date: Date) => void;
}) {
    const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 : 0;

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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-none shadow-lg">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium opacity-80">Total Net Worth</CardTitle>
                    <Landmark className="h-4 w-4 opacity-70" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">₹{netWorth.toLocaleString()}</div>
                    <p className="text-xs opacity-70 mt-1">Available across all sources</p>
                </CardContent>
            </Card>

            <Card className="shadow-md">
                <CardHeader className="pb-2">
                    <div className="flex items-center justify-between mb-2">
                        <CardTitle className="text-sm font-medium">Monthly Flow</CardTitle>
                        {selectedMonth && (
                            <div className="flex items-center gap-1 bg-slate-100 rounded-lg p-0.5">
                                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-md hover:bg-white hover:shadow-sm" onClick={handlePrevMonth}>
                                    <ChevronLeft className="h-3 w-3" />
                                </Button>
                                <span className="text-[10px] font-bold uppercase w-16 text-center text-slate-600">
                                    {format(selectedMonth, 'MMM yy')}
                                </span>
                                <Button variant="ghost" size="icon" className="h-6 w-6 rounded-md hover:bg-white hover:shadow-sm" onClick={handleNextMonth}>
                                    <ChevronRight className="h-3 w-3" />
                                </Button>
                            </div>
                        )}
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="flex justify-between items-baseline mb-1">
                        <span className="text-xs text-muted-foreground font-medium uppercase">In</span>
                        <span className="text-xl font-bold text-emerald-600">+₹{monthlyIncome.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-baseline mb-2">
                        <span className="text-xs text-muted-foreground font-medium uppercase">Out</span>
                        <span className="text-xl font-bold text-rose-500">-₹{monthlyExpense.toLocaleString()}</span>
                    </div>
                </CardContent>
            </Card>

            <Card className="shadow-md">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium">Savings Rate</CardTitle>
                    <Wallet className="h-4 w-4 text-blue-500" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold text-blue-600">{savingsRate.toFixed(1)}%</div>
                    <Progress value={Math.max(0, Math.min(100, savingsRate))} className="h-2 mt-2 bg-blue-100" />
                    <p className="text-xs text-muted-foreground mt-2">
                        {savingsRate > 20 ? 'Great saving habit!' : 'Keep building your savings.'}
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
