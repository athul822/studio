"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Transaction, MoneySource } from "@/lib/types";
import { getFilteredTransactions, TransactionFilters } from "@/lib/supabase/money";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Search, X } from "lucide-react";
import { format } from "date-fns";
import { TransactionItem } from "./RecentTransactions";
import { Button } from "@/components/ui/button";

export function AllTransactionsView({
  userId,
  sources,
  onEditTransaction,
  refreshTrigger = 0,
}: {
  userId: string;
  sources: MoneySource[];
  onBack?: () => void;
  onEditTransaction: (tx: Transaction) => void;
  refreshTrigger?: number;
}) {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TransactionFilters>({
    monthYear: format(new Date(), "yyyy-MM"),
    sourceId: "all",
    type: "all",
    category: "all",
    search: "",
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
  }, [fetchTransactions, refreshTrigger]);

  const categories = useMemo(() => {
    const set = new Set<string>([
      "Food",
      "Transport",
      "Shopping",
      "Bills",
      "Rent",
      "Entertainment",
      "Health",
      "Salary",
      "Freelance",
      "Other",
    ]);
    transactions.forEach((tx) => {
      if (tx.category) set.add(tx.category);
    });
    return Array.from(set).sort();
  }, [transactions]);

  const hasActiveFilters =
    Boolean(filters.search) ||
    filters.type !== "all" ||
    filters.category !== "all" ||
    filters.sourceId !== "all";

  return (
    <div className="space-y-3">
      {/* Compact Search & Filters */}
      <Card className="border-border/80 bg-card p-3 shadow-sm space-y-2.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search description or category..."
            className="h-10 pl-9 pr-8 bg-background"
            value={filters.search || ""}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, search: e.target.value }))
            }
          />
          {filters.search && (
            <button
              type="button"
              onClick={() => setFilters((prev) => ({ ...prev, search: "" }))}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Input
            type="month"
            aria-label="Filter by month"
            className="h-9 bg-background text-xs"
            value={filters.monthYear || ""}
            onChange={(e) =>
              setFilters((prev) => ({ ...prev, monthYear: e.target.value }))
            }
          />

          <Select
            value={filters.type || "all"}
            onValueChange={(val) =>
              setFilters((prev) => ({ ...prev, type: val as any }))
            }
          >
            <SelectTrigger className="h-9 bg-background text-xs">
              <SelectValue placeholder="All Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="income">Income</SelectItem>
              <SelectItem value="expense">Expense</SelectItem>
              <SelectItem value="transfer">Transfer</SelectItem>
            </SelectContent>
          </Select>

          <Select
            value={filters.category || "all"}
            onValueChange={(val) =>
              setFilters((prev) => ({ ...prev, category: val }))
            }
          >
            <SelectTrigger className="h-9 bg-background text-xs">
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.sourceId || "all"}
            onValueChange={(val) =>
              setFilters((prev) => ({ ...prev, sourceId: val }))
            }
          >
            <SelectTrigger className="h-9 bg-background text-xs">
              <SelectValue placeholder="All Accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {sources.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {hasActiveFilters && (
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  sourceId: "all",
                  type: "all",
                  category: "all",
                  search: "",
                }))
              }
            >
              Reset filters
            </Button>
          </div>
        )}
      </Card>

      {/* Transactions List */}
      <Card className="border-border/80 bg-card p-2 shadow-sm">
        {loading ? (
          <div className="py-10 text-center text-sm text-muted-foreground">
            Loading transactions...
          </div>
        ) : transactions.length > 0 ? (
          <div className="divide-y divide-border/50">
            {transactions.map((tx) => (
              <TransactionItem
                key={tx.id}
                transaction={tx}
                onClick={onEditTransaction}
              />
            ))}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-muted-foreground">
            No transactions found for the selected filters.
          </div>
        )}
      </Card>
    </div>
  );
}
