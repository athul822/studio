"use client";

import { MoneySummaryCards } from "@/components/money/MoneySummaryCards";
import { MoneySourceList } from "@/components/money/MoneySourceList";
import { RecentTransactions } from "@/components/money/RecentTransactions";
import { TransactionModal } from "@/components/money/TransactionModal";
import { AddMoneySourceModal } from "@/components/money/AddMoneySourceModal";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useEffect, useState, useCallback } from "react";
import { MoneySource, Transaction, Debt } from "@/lib/types";
import { getMoneySources, getFilteredTransactions, getDebts } from "@/lib/supabase/money";
import { calculateNetWorth } from "@/lib/utils/money";
import { format } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { DebtManagement } from "@/components/money/DebtManagement";
import { BudgetManagement } from "@/components/money/BudgetManagement";
import { SavingsManagement } from "@/components/money/SavingsManagement";
import { AllTransactionsView } from "@/components/money/AllTransactionsView";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type MoneySection = "overview" | "transactions" | "budgets" | "debts" | "savings";

const SECTIONS: { id: MoneySection; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "transactions", label: "Transactions" },
  { id: "budgets", label: "Budgets" },
  { id: "debts", label: "Debts" },
  { id: "savings", label: "Savings" },
];

export default function MoneyStatsPage() {
  const { user } = useAuth();
  const [sources, setSources] = useState<MoneySource[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [debts, setDebts] = useState<Debt[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [isSourceModalOpen, setIsSourceModalOpen] = useState(false);

  const [editingSource, setEditingSource] = useState<MoneySource | undefined>(undefined);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | undefined>(undefined);

  const [activeSection, setActiveSection] = useState<MoneySection>("overview");
  const [currentMonth, setCurrentMonth] = useState(new Date());

  const fetchData = useCallback(async () => {
    if (!user) return;
    try {
      const [sourcesData, txData, debtData] = await Promise.all([
        getMoneySources(user.id),
        getFilteredTransactions(user.id, { monthYear: format(currentMonth, "yyyy-MM") }),
        getDebts(user.id),
      ]);
      setSources(sourcesData);
      setTransactions(txData);
      setDebts(debtData);
      setRefreshTrigger((prev) => prev + 1);
    } catch (error) {
      console.error("Error loading money data:", error);
    } finally {
      setLoading(false);
    }
  }, [user, currentMonth]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    const onTxSaved = () => {
      fetchData();
    };
    window.addEventListener("lifesync:transaction-saved", onTxSaved);
    return () => window.removeEventListener("lifesync:transaction-saved", onTxSaved);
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

  const monthlyIncome = transactions
    .filter((t) => t.type === "income")
    .reduce((acc, t) => acc + Number(t.amount), 0);
  const monthlyExpense = transactions
    .filter((t) => t.type === "expense")
    .reduce((acc, t) => acc + Number(t.amount), 0);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="h-7 w-7 animate-spin rounded-full border-b-2 border-primary" />
      </div>
    );
  }

  const netWorth = calculateNetWorth(sources);
  const owesMe = debts
    .filter((d) => d.type === "owed_to_me" && d.status !== "settled")
    .reduce((acc, d) => acc + Number(d.current_balance), 0);
  const iOwe = debts
    .filter((d) => (d.type === "owed_by_me" || d.type === "loan") && d.status !== "settled")
    .reduce((acc, d) => acc + Number(d.current_balance), 0);

  return (
    <div className="space-y-4 p-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Money Tracker
          </h1>
          <p className="text-xs text-muted-foreground">
            Manage accounts, cash flow & goals
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => setIsTxModalOpen(true)}
          className="h-10 shrink-0 rounded-xl px-3 font-medium"
        >
          <Plus className="mr-1.5 h-4 w-4" />
          New Transaction
        </Button>
      </div>

      {/* Horizontally Scrollable Section Tabs */}
      <div
        role="tablist"
        aria-label="Money Tracker sections"
        className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-hide"
      >
        {SECTIONS.map((section) => {
          const isActive = activeSection === section.id;
          return (
            <button
              key={section.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveSection(section.id)}
              className={cn(
                "min-h-[38px] shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "border border-border/80 bg-card text-muted-foreground hover:text-foreground"
              )}
            >
              {section.label}
            </button>
          );
        })}
      </div>

      {/* Active Section Content */}
      {activeSection === "overview" && (
        <div className="space-y-4">
          <MoneySummaryCards
            netWorth={netWorth}
            monthlyIncome={monthlyIncome}
            monthlyExpense={monthlyExpense}
            selectedMonth={currentMonth}
            onMonthChange={setCurrentMonth}
          />

          <MoneySourceList
            sources={sources}
            onAddSource={() => setIsSourceModalOpen(true)}
            onEditSource={handleEditSource}
          />

          <RecentTransactions
            transactions={transactions}
            onEditTransaction={handleEditTransaction}
            onViewAll={() => setActiveSection("transactions")}
          />

          {(owesMe > 0 || iOwe > 0) && (
            <Card className="border-border/80 bg-card p-3.5 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Debt Snapshot
                </span>
                <button
                  type="button"
                  onClick={() => setActiveSection("debts")}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Manage
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-emerald-500/10 p-2.5">
                  <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                    Owes Me
                  </p>
                  <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    ₹{owesMe.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-lg bg-rose-500/10 p-2.5">
                  <p className="text-[11px] font-medium text-rose-700 dark:text-rose-400">
                    I Owe
                  </p>
                  <p className="text-sm font-bold text-rose-700 dark:text-rose-400 tabular-nums">
                    ₹{iOwe.toLocaleString()}
                  </p>
                </div>
              </div>
            </Card>
          )}
        </div>
      )}

      {activeSection === "transactions" && user && (
        <AllTransactionsView
          userId={user.id}
          sources={sources}
          onEditTransaction={handleEditTransaction}
          refreshTrigger={refreshTrigger}
        />
      )}

      {activeSection === "debts" && user && (
        <DebtManagement
          userId={user.id}
          sources={sources}
          onClose={() => setActiveSection("overview")}
        />
      )}

      {activeSection === "budgets" && user && (
        <BudgetManagement
          userId={user.id}
          onClose={() => setActiveSection("overview")}
        />
      )}

      {activeSection === "savings" && user && (
        <SavingsManagement
          userId={user.id}
          onClose={() => setActiveSection("overview")}
        />
      )}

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
