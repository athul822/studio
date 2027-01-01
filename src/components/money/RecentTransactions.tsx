'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Transaction } from "@/lib/types";
import { format } from "date-fns";
import { parseLocalDate } from "@/lib/utils/date";
import { ArrowUpCircle, ArrowDownCircle, ArrowRightCircle, ChevronRight, Utensils, Car, ShoppingBag, Receipt, Home, Gamepad2, HeartPulse, Wallet, Smile } from "lucide-react";
import { Button } from "@/components/ui/button";

export function TransactionItem({
    transaction,
    onClick
}: {
    transaction: Transaction;
    onClick?: (tx: Transaction) => void;
}) {
    const tx = transaction;

    const getCategoryIcon = (category: string, type: string) => {
        const cat = category.toLowerCase();
        if (cat.includes('food') || cat.includes('restaurant')) return <Utensils className="h-5 w-5" />;
        if (cat.includes('transp') || cat.includes('cab') || cat.includes('fuel')) return <Car className="h-5 w-5" />;
        if (cat.includes('shop') || cat.includes('cloth')) return <ShoppingBag className="h-5 w-5" />;
        if (cat.includes('bill') || cat.includes('recharge')) return <Receipt className="h-5 w-5" />;
        if (cat.includes('rent') || cat.includes('home')) return <Home className="h-5 w-5" />;
        if (cat.includes('ent') || cat.includes('movie')) return <Gamepad2 className="h-5 w-5" />;
        if (cat.includes('health') || cat.includes('med')) return <HeartPulse className="h-5 w-5" />;
        if (cat.includes('salary') || cat.includes('income')) return <Wallet className="h-5 w-5" />;
        if (cat.includes('bonus')) return <Smile className="h-5 w-5" />;

        if (type === 'income') return <ArrowUpCircle className="h-5 w-5" />;
        if (type === 'expense') return <ArrowDownCircle className="h-5 w-5" />;
        return <ArrowRightCircle className="h-5 w-5" />;
    };

    return (
        <div
            className="flex items-center justify-between p-3 rounded-xl bg-card shadow-sm border border-border/80 mb-2 cursor-pointer hover:shadow-md transition-shadow group"
            onClick={() => onClick?.(tx)}
        >
            <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className={`p-1.5 rounded-xl flex-shrink-0 ${tx.type === 'income' ? 'bg-emerald-50 text-emerald-600' :
                    tx.type === 'expense' ? 'bg-rose-50 text-rose-600' :
                        'bg-blue-50 text-blue-600'
                    }`}>
                    {getCategoryIcon(tx.category, tx.type)}
                </div>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-sm truncate group-hover:text-primary transition-colors">{tx.description || tx.category}</p>
                    <p className="text-[10px] text-muted-foreground uppercase tracking-tight truncate">
                        {format(parseLocalDate(tx.transaction_date), 'MMM d, yyyy')} • {tx.category}
                    </p>
                </div>
            </div>
            <div className="text-right flex-shrink-0 ml-2">
                <p className={`font-bold text-sm ${tx.type === 'income' ? 'text-emerald-600' :
                    tx.type === 'expense' ? 'text-rose-600' :
                        'text-blue-600'
                    }`}>
                    {tx.type === 'expense' ? '-' : tx.type === 'income' ? '+' : ''}
                    ₹{tx.amount.toLocaleString()}
                </p>
                <p className="text-[10px] text-muted-foreground">Successfully logged</p>
            </div>
        </div>
    );
}

export function RecentTransactions({
    transactions,
    onEditTransaction,
    onViewAll
}: {
    transactions: Transaction[];
    onEditTransaction?: (tx: Transaction) => void;
    onViewAll?: () => void;
}) {
    return (
        <Card className="border-none shadow-sm bg-muted/30">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-semibold">Recent Transactions</CardTitle>
                <Button
                    variant="link"
                    size="sm"
                    className="text-primary hover:no-underline px-0"
                    onClick={onViewAll}
                >
                    View All <ChevronRight className="h-4 w-4 ml-1" />
                </Button>
            </CardHeader>
            <CardContent className="space-y-1">
                {transactions.map(tx => (
                    <TransactionItem
                        key={tx.id}
                        transaction={tx}
                        onClick={onEditTransaction}
                    />
                ))}
                {transactions.length === 0 && (
                    <div className="text-center py-6 text-muted-foreground text-sm">
                        No transactions found.
                    </div>
                )}
            </CardContent>
        </Card>
    );
}
