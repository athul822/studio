'use client';

import { useState, useEffect, useCallback } from "react";
import { Transaction, MoneySource, TransactionType } from "@/lib/types";
import { getFilteredTransactions, TransactionFilters } from "@/lib/supabase/money";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Search } from "lucide-react";
import { format } from "date-fns";
import { TransactionItem } from "./RecentTransactions";

export function AllTransactionsView({
    userId,
    sources,
    onBack,
    onEditTransaction
}: {
    userId: string;
    sources: MoneySource[];
    onBack: () => void;
    onEditTransaction: (tx: Transaction) => void;
}) {
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [filters, setFilters] = useState<TransactionFilters>({
        monthYear: format(new Date(), 'yyyy-MM'),
        sourceId: 'all',
        type: 'all'
    });

    const fetchTransactions = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getFilteredTransactions(userId, filters);
            setTransactions(data);
        } catch (error) {
            console.error("Failed to fetch transactions", error);
        } finally {
            setLoading(false);
        }
    }, [userId, filters]);

    useEffect(() => {
        fetchTransactions();
    }, [fetchTransactions]);

    return (
        <div className="space-y-6 animate-in slide-in-from-right duration-300">
            {/* Header */}
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={onBack} className="rounded-full">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                <div>
                    <h2 className="text-xl font-bold text-slate-900">All Transactions</h2>
                    <p className="text-sm text-slate-500">History & Details</p>
                </div>
            </div>

            {/* Filters */}
            <Card className="p-4 border-slate-100 shadow-sm bg-white">
                <div className="flex flex-col md:flex-row gap-4">
                    <div className="flex-1">
                        <label className="text-xs font-semibold text-slate-500 mb-1 block">Search</label>
                        <div className="relative">
                            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
                            <Input
                                placeholder="Search description..."
                                className="pl-9 bg-slate-50 border-slate-200"
                                value={filters.search || ''}
                                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                            />
                        </div>
                    </div>
                    <div className="w-full md:w-40">
                        <label className="text-xs font-semibold text-slate-500 mb-1 block">Month</label>
                        <Input
                            type="month"
                            className="bg-slate-50 border-slate-200"
                            value={filters.monthYear || ''}
                            onChange={(e) => setFilters(prev => ({ ...prev, monthYear: e.target.value }))}
                        />
                    </div>
                    <div className="w-full md:w-40">
                        <label className="text-xs font-semibold text-slate-500 mb-1 block">Type</label>
                        <Select
                            value={filters.type}
                            onValueChange={(val) => setFilters(prev => ({ ...prev, type: val as any }))}
                        >
                            <SelectTrigger className="bg-slate-50 border-slate-200">
                                <SelectValue placeholder="All Types" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Types</SelectItem>
                                <SelectItem value="income">Income</SelectItem>
                                <SelectItem value="expense">Expense</SelectItem>
                                <SelectItem value="transfer">Transfer</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="w-full md:w-48">
                        <label className="text-xs font-semibold text-slate-500 mb-1 block">Source</label>
                        <Select
                            value={filters.sourceId}
                            onValueChange={(val) => setFilters(prev => ({ ...prev, sourceId: val }))}
                        >
                            <SelectTrigger className="bg-slate-50 border-slate-200">
                                <SelectValue placeholder="All Sources" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">All Sources</SelectItem>
                                {sources.map(s => (
                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </Card>

            {/* List */}
            <div className="space-y-1">
                {loading ? (
                    <div className="text-center py-10 text-muted-foreground">Loading transactions...</div>
                ) : transactions.length > 0 ? (
                    transactions.map(tx => (
                        <TransactionItem
                            key={tx.id}
                            transaction={tx}
                            onClick={onEditTransaction}
                        />
                    ))
                ) : (
                    <div className="text-center py-10 text-muted-foreground">
                        No transactions found for the selected filters.
                    </div>
                )}
            </div>
        </div>
    )
}
