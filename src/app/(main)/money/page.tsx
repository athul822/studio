'use client';

import {
    MoneySummaryCards
} from "@/components/money/MoneySummaryCards";
import { MoneySourceList } from "@/components/money/MoneySourceList";
import { RecentTransactions } from "@/components/money/RecentTransactions";
import { Button } from "@/components/ui/button";
import { PlusCircle, Search, Filter, History } from "lucide-react";
import { useEffect, useState } from "react";
import { MoneySource, Transaction } from "@/lib/types";
import { getMoneySources, getTransactions } from "@/lib/supabase/money";
import { useAuth } from "@/hooks/use-auth";

export default function MoneyStatsPage() {
    const { user } = useAuth();
    const [sources, setSources] = useState<MoneySource[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;

        const fetchData = async () => {
            try {
                const [sourcesData, txData] = await Promise.all([
                    getMoneySources(user.id),
                    getTransactions(user.id, 5)
                ]);
                setSources(sourcesData);
                setTransactions(txData);
            } catch (error) {
                console.error("Error loading money data:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user]);

    const totalNetWorth = sources.reduce((acc, source) => acc + Number(source.current_balance), 0);
    const monthlyIncome = transactions
        .filter(t => t.type === 'income')
        .reduce((acc, t) => acc + Number(t.amount), 0);
    const monthlyExpense = transactions
        .filter(t => t.type === 'expense')
        .reduce((acc, t) => acc + Number(t.amount), 0);

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading financial data...</div>;
    }

    return (
        <div className="p-4 md:p-6 space-y-6 bg-slate-50 min-h-screen pb-20">
            {/* Header section */}
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Money Tracker</h1>
                        <p className="text-sm text-slate-500">Manage your wealth and flow</p>
                    </div>
                </div>

                {/* Quick actions row */}
                <div className="flex gap-2 w-full overflow-x-auto pb-1 scrollbar-hide">
                    <Button className="rounded-full gap-2 shadow-sm font-semibold whitespace-nowrap">
                        <PlusCircle className="h-4 w-4" /> Add Transaction
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full shadow-sm flex-shrink-0">
                        <Search className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full shadow-sm flex-shrink-0">
                        <Filter className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="icon" className="rounded-full shadow-sm flex-shrink-0">
                        <History className="h-4 w-4" />
                    </Button>
                </div>
            </div>

            {/* Top Cards Section */}
            <MoneySummaryCards
                netWorth={totalNetWorth}
                monthlyIncome={monthlyIncome}
                monthlyExpense={monthlyExpense}
            />

            {/* Sources & History Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
                <div className="lg:col-span-2">
                    <MoneySourceList sources={sources} />
                </div>
                <div className="lg:col-span-3">
                    <RecentTransactions transactions={transactions} />
                </div>
            </div>

            {/* Extra Tools Placeholder Section */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Button variant="ghost" className="flex flex-col h-auto py-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <span className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Budgets</span>
                    <span className="text-xl font-bold text-indigo-600">Plan</span>
                </Button>
                <Button variant="ghost" className="flex flex-col h-auto py-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <span className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Debts</span>
                    <span className="text-xl font-bold text-rose-500">Owes</span>
                </Button>
                <Button variant="ghost" className="flex flex-col h-auto py-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <span className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Reports</span>
                    <span className="text-xl font-bold text-amber-500">Analysis</span>
                </Button>
                <Button variant="ghost" className="flex flex-col h-auto py-4 bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <span className="text-xs font-semibold text-slate-500 mb-2 uppercase tracking-wider">Savings</span>
                    <span className="text-xl font-bold text-emerald-500">Goals</span>
                </Button>
            </div>
        </div>
    );
}
