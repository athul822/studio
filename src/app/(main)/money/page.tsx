'use client';

import {
    MoneySummaryCards
} from "@/components/money/MoneySummaryCards";
import { MoneySourceList } from "@/components/money/MoneySourceList";
import { RecentTransactions } from "@/components/money/RecentTransactions";
import { TransactionModal } from "@/components/money/TransactionModal";
import { AddMoneySourceModal } from "@/components/money/AddMoneySourceModal";
import { Button } from "@/components/ui/button";
import { PlusCircle, Search, Filter } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { MoneySource, Transaction } from "@/lib/types";
import { getMoneySources, getTransactions } from "@/lib/supabase/money";
import { useAuth } from "@/hooks/use-auth";

export default function MoneyStatsPage() {
    const { user } = useAuth();
    const [sources, setSources] = useState<MoneySource[]>([]);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal states
    const [isTxModalOpen, setIsTxModalOpen] = useState(false);
    const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);

    // Edit states
    const [editingSource, setEditingSource] = useState<MoneySource | undefined>(undefined);
    const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);

    const fetchData = useCallback(async () => {
        if (!user) return;
        try {
            const [sourcesData, txData] = await Promise.all([
                getMoneySources(user.id),
                getTransactions(user.id, 10)
            ]);
            setSources(sourcesData);
            setTransactions(txData);
        } catch (error) {
            console.error("Error loading money data:", error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleEditSource = (source: MoneySource) => {
        setEditingSource(source);
        setIsSourceModalOpen(true);
    };

    const handleEditTransaction = (tx: Transaction) => {
        setEditingTransaction(tx);
        setIsTxModalOpen(true);
    };

    const handleCloseSourceModal = () => {
        setIsSourceModalOpen(false);
        setEditingSource(undefined);
    };

    const handleCloseTxModal = () => {
        setIsTxModalOpen(false);
        setEditingTransaction(undefined);
    };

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
                <div className="flex gap-2 w-full overflow-x-auto pb-1 scrollbar-hide justify-between">

                    <Button
                        variant="outline"
                        onClick={() => setIsTxModalOpen(true)}
                        className="rounded-full gap-2 shadow-sm font-semibold whitespace-nowrap bg-white"
                    >
                        <PlusCircle className="h-4 w-4" /> Add Transaction
                    </Button>
                    <div className="flex gap-2">
                        <Button variant="outline" size="icon" className="rounded-full shadow-sm flex-shrink-0 bg-white">
                            <Search className="h-4 w-4" />
                        </Button>
                        <Button variant="outline" size="icon" className="rounded-full shadow-sm flex-shrink-0 bg-white">
                            <Filter className="h-4 w-4" />
                        </Button>
                    </div>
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
                    <MoneySourceList
                        sources={sources}
                        onAddSource={() => setIsSourceModalOpen(true)}
                        onEditSource={handleEditSource}
                    />
                </div>
                <div className="lg:col-span-3">
                    <RecentTransactions
                        transactions={transactions}
                        onEditTransaction={handleEditTransaction}
                    />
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

            {/* Modals */}
            {user && (
                <>
                    <TransactionModal
                        isOpen={isTxModalOpen}
                        onClose={handleCloseTxModal}
                        userId={user.id}
                        sources={sources}
                        onSuccess={fetchData}
                        initialData={editingTransaction}
                    />
                    <AddMoneySourceModal
                        isOpen={isSourceModalOpen}
                        onClose={handleCloseSourceModal}
                        userId={user.id}
                        onSuccess={fetchData}
                        initialData={editingSource}
                    />
                </>
            )}
        </div>
    );
}
