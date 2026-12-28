'use client';

import { useState, useEffect } from "react";
import { Budget, Transaction } from "@/lib/types";
import { getBudgets, addBudget, updateBudget, deleteBudget, getTransactions } from "@/lib/supabase/money";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Plus, Target, PieChart, ChevronLeft, ChevronRight, Calculator } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatLocalMonth } from "@/lib/utils/date";

const EXPENSE_CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Rent", "Entertainment", "Health", "Other"];

export function BudgetManagement({ userId, onClose }: { userId: string; onClose: () => void }) {
    const { toast } = useToast();
    const [budgets, setBudgets] = useState<Budget[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);

    // Budget Form State
    const [newBudget, setNewBudget] = useState({
        category: "Food",
        amount: "",
        alert_threshold: 80
    });

    const currentMonth = formatLocalMonth(); // YYYY-MM

    const fetchData = async () => {
        try {
            const [budgetData, txData] = await Promise.all([
                getBudgets(userId, currentMonth),
                getTransactions(userId, 500) // Get more for budget calculation
            ]);
            setBudgets(budgetData);
            setTransactions(txData);
        } catch (error) {
            console.error("Error fetching budget data:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, [userId]);

    const handleAddBudget = async () => {
        if (!newBudget.amount) return;
        try {
            await addBudget(userId, {
                category: newBudget.category,
                amount: parseFloat(newBudget.amount),
                month_year: currentMonth,
                alert_threshold: newBudget.alert_threshold
            });
            toast({ title: "Budget created" });
            setIsAddModalOpen(false);
            fetchData();
        } catch (error: any) {
            toast({ title: "Error creating budget", description: "This category might already have a budget for this month.", variant: "destructive" });
        }
    };

    const handleDelete = async (budgetId: string) => {
        if (!confirm("Remove this budget?")) return;
        try {
            await deleteBudget(userId, budgetId);
            toast({ title: "Budget removed" });
            fetchData();
        } catch (error: any) {
            toast({ title: "Error", description: error.message, variant: "destructive" });
        }
    };

    const calculateSpent = (category: string) => {
        return transactions
            .filter(t => t.type === 'expense' &&
                t.category === category &&
                t.transaction_date.startsWith(currentMonth))
            .reduce((acc, t) => acc + Number(t.amount), 0);
    };

    const totalBudget = budgets.reduce((acc, b) => acc + Number(b.amount), 0);
    const totalSpent = budgets.reduce((acc, b) => acc + calculateSpent(b.category), 0);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">Budgets</h2>
                    <p className="text-xs text-slate-500">Plan your spending for {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
                </div>
                <div className="flex gap-2">
                    <Button variant="outline" size="sm" onClick={() => setIsAddModalOpen(true)} className="rounded-full gap-2">
                        <Plus className="h-4 w-4" /> New
                    </Button>
                    <Button variant="outline" size="sm" onClick={onClose} className="rounded-full">Back</Button>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4">
                <Card className="p-5 bg-slate-900 border-slate-800 rounded-3xl shadow-xl overflow-hidden relative">
                    <div className="relative z-10">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Overall Progress</p>
                        <div className="flex items-baseline gap-2 mb-4">
                            <p className="text-3xl font-black text-white">₹{totalSpent.toLocaleString()}</p>
                            <p className="text-sm font-medium text-slate-400">/ ₹{totalBudget.toLocaleString()}</p>
                        </div>
                        <Progress
                            value={(totalSpent / (totalBudget || 1)) * 100}
                            className="h-2 bg-slate-800"
                            indicatorClassName={totalSpent > totalBudget ? "bg-rose-500" : "bg-indigo-500"}
                        />
                    </div>
                    <div className="absolute top-0 right-0 p-8 opacity-10">
                        <PieChart className="h-24 w-24 text-white" />
                    </div>
                </Card>
            </div>

            <div className="space-y-4">
                {budgets.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                        <Target className="h-12 w-12 text-slate-300 mx-auto mb-3" />
                        <p className="text-sm text-slate-500">No budgets set for this month.</p>
                    </div>
                ) : (
                    budgets.map((budget) => {
                        const spent = calculateSpent(budget.category);
                        const progress = (spent / budget.amount) * 100;
                        const isOver = spent > budget.amount;
                        const isNear = progress > budget.alert_threshold;

                        return (
                            <Card key={budget.id} className="p-4 rounded-2xl border-slate-100 shadow-sm relative group">
                                <div className="flex items-center justify-between mb-3">
                                    <div className="flex items-center gap-3">
                                        <div className={`p-2 rounded-xl ${isOver ? 'bg-rose-100 text-rose-600' : isNear ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-600'}`}>
                                            <Calculator className="h-4 w-4" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-slate-900">{budget.category}</p>
                                            <p className="text-[8px] text-slate-400 font-bold uppercase tracking-tight">₹{spent.toLocaleString()} spent</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-black text-slate-900">₹{budget.amount.toLocaleString()}</p>
                                        <button
                                            onClick={() => handleDelete(budget.id)}
                                            className="text-[8px] text-rose-500 font-bold uppercase tracking-tight opacity-0 group-hover:opacity-100 transition-opacity"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                                <Progress
                                    value={Math.min(progress, 100)}
                                    className="h-1.5 bg-slate-100"
                                    indicatorClassName={isOver ? 'bg-rose-500' : isNear ? 'bg-amber-500' : 'bg-emerald-500'}
                                />
                                {isOver && (
                                    <p className="mt-2 text-[8px] text-rose-500 font-bold uppercase tracking-widest flex items-center gap-1">
                                        <ChevronRight className="h-2 w-2" /> Over budget by ₹{(spent - budget.amount).toLocaleString()}
                                    </p>
                                )}
                            </Card>
                        );
                    })
                )}
            </div>

            <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
                <DialogContent className="sm:max-w-[400px] rounded-3xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Set Category Budget</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Category</label>
                            <Select
                                value={newBudget.category}
                                onValueChange={(val) => setNewBudget({ ...newBudget, category: val })}
                            >
                                <SelectTrigger className="rounded-xl">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    {EXPENSE_CATEGORIES.map(cat => (
                                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-[10px] font-bold text-slate-500 uppercase">Monthly Limit (₹)</label>
                            <Input
                                type="number"
                                className="rounded-xl"
                                placeholder="e.g. 5000"
                                value={newBudget.amount}
                                onChange={(e) => setNewBudget({ ...newBudget, amount: e.target.value })}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setIsAddModalOpen(false)} className="rounded-xl">Cancel</Button>
                        <Button onClick={handleAddBudget} className="rounded-xl bg-slate-900">Save Budget</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
