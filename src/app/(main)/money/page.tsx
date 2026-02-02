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
import { getMoneySources, getFilteredTransactions, getDebts } from "@/lib/supabase/money";
import { format } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { DebtManagement } from "@/components/money/DebtManagement";
import { BudgetManagement } from "@/components/money/BudgetManagement";
import { SavingsManagement } from "@/components/money/SavingsManagement";
import { AllTransactionsView } from "@/components/money/AllTransactionsView";
import { Debt } from "@/lib/types";
import { PiggyBank, Target, Users, BarChart3, ChevronLeft } from "lucide-react";
import { Card } from "@/components/ui/card";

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

    // Navigation state
    const [activeSection, setActiveSection] = useState<'main' | 'debts' | 'budgets' | 'savings' | 'transactions'>('main');
    const [debts, setDebts] = useState<Debt[]>([]);
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const fetchData = useCallback(async () => {
        if (!user) return;
        try {
            const [sourcesData, txData, debtData] = await Promise.all([
                getMoneySources(user.id),
                getFilteredTransactions(user.id, { monthYear: format(currentMonth, 'yyyy-MM') }),
                getDebts(user.id)
            ]);
            setSources(sourcesData);
            setTransactions(txData);
            setDebts(debtData);
        } catch (error) {
            console.error("Error loading money data:", error);
        } finally {
            setLoading(false);
        }
    }, [user, currentMonth]);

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

    // Calculations for summary cards
    const netWorth = sources.reduce((acc, s) => {
        if (s.source_type === 'credit_card' && s.metadata?.credit_limit) {
            return acc + (Number(s.current_balance) - Number(s.metadata.credit_limit));
        }
        return acc + Number(s.current_balance);
    }, 0);
    const owesMe = debts.filter(d => d.type === 'owed_to_me' && d.status !== 'settled').reduce((acc, d) => acc + Number(d.current_balance), 0);
    const iOwe = debts.filter(d => (d.type === 'owed_by_me' || d.type === 'loan') && d.status !== 'settled').reduce((acc, d) => acc + Number(d.current_balance), 0);

    const renderMainContent = () => (
        <>
            {/* Top Cards Section */}
            <MoneySummaryCards
                netWorth={netWorth}
                monthlyIncome={monthlyIncome}
                monthlyExpense={monthlyExpense}
                selectedMonth={currentMonth}
                onMonthChange={setCurrentMonth}
            />

            {/* Debts Summary Card */}
            <Card className="p-4 bg-white border border-slate-100 rounded-3xl shadow-sm overflow-hidden relative group">
                <div className="flex items-center justify-between relative z-10">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600">
                            <Users className="h-5 w-5" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-slate-900">Debt Snapshot</p>
                            <p className="text-[10px] text-slate-500 font-medium">Net Debt Position</p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className={`text-lg font-black ${(owesMe - iOwe) >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                            ₹{(owesMe - iOwe).toLocaleString()}
                        </p>
                    </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2 relative z-10">
                    <div className="p-2 bg-emerald-50 rounded-xl">
                        <p className="text-[8px] font-bold text-emerald-600 uppercase tracking-tighter">Owes Me</p>
                        <p className="text-sm font-black text-emerald-700">₹{owesMe.toLocaleString()}</p>
                    </div>
                    <div className="p-2 bg-rose-50 rounded-xl">
                        <p className="text-[8px] font-bold text-rose-600 uppercase tracking-tighter">I Owe</p>
                        <p className="text-sm font-black text-rose-700">₹{iOwe.toLocaleString()}</p>
                    </div>
                </div>
                <Users className="absolute -bottom-4 -right-4 h-24 w-24 text-slate-50 opacity-10" />
            </Card>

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
                        onViewAll={() => setActiveSection('transactions')}
                    />
                </div>
            </div>

            {/* Tools Menu Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Button
                    variant="ghost"
                    onClick={() => setActiveSection('budgets')}
                    className="flex flex-col h-auto py-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all group"
                >
                    <div className="p-3 bg-indigo-50 rounded-2xl text-indigo-600 group-hover:scale-110 transition-transform mb-3">
                        <Target className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-widest">Planning</span>
                    <span className="text-lg font-black text-slate-900">Budgets</span>
                </Button>
                <Button
                    variant="ghost"
                    onClick={() => setActiveSection('debts')}
                    className="flex flex-col h-auto py-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all group"
                >
                    <div className="p-3 bg-rose-50 rounded-2xl text-rose-500 group-hover:scale-110 transition-transform mb-3">
                        <Users className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-widest">Tracking</span>
                    <span className="text-lg font-black text-slate-900">Debts</span>
                </Button>
                <Button
                    variant="ghost"
                    onClick={() => setActiveSection('savings')}
                    className="flex flex-col h-auto py-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all group"
                >
                    <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600 group-hover:scale-110 transition-transform mb-3">
                        <PiggyBank className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-widest">Future</span>
                    <span className="text-lg font-black text-slate-900">Savings</span>
                </Button>
                <Button
                    variant="ghost"
                    className="flex flex-col h-auto py-5 bg-white border border-slate-100 rounded-3xl shadow-sm hover:shadow-md transition-all group opacity-60"
                >
                    <div className="p-3 bg-amber-50 rounded-2xl text-amber-500 group-hover:scale-110 transition-transform mb-3">
                        <BarChart3 className="h-6 w-6" />
                    </div>
                    <span className="text-[10px] font-bold text-slate-400 mb-1 uppercase tracking-widest">Analysis</span>
                    <span className="text-lg font-black text-slate-900">Reports</span>
                </Button>
            </div>
        </>
    );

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
                    {activeSection !== 'main' && (
                        <Button
                            variant="ghost"
                            onClick={() => setActiveSection('main')}
                            className="rounded-full gap-2 shadow-sm font-semibold whitespace-nowrap bg-white border"
                        >
                            <ChevronLeft className="h-4 w-4" /> Home
                        </Button>
                    )}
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

            {activeSection === 'main' && renderMainContent()}
            {activeSection === 'debts' && user && <DebtManagement userId={user.id} sources={sources} onClose={() => setActiveSection('main')} />}
            {activeSection === 'budgets' && user && <BudgetManagement userId={user.id} onClose={() => setActiveSection('main')} />}
            {activeSection === 'savings' && user && <SavingsManagement userId={user.id} onClose={() => setActiveSection('main')} />}
            {activeSection === 'transactions' && user && (
                <AllTransactionsView
                    userId={user.id}
                    sources={sources}
                    onBack={() => setActiveSection('main')}
                    onEditTransaction={handleEditTransaction}
                />
            )}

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
