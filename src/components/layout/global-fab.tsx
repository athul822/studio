"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, CalendarCheck, IndianRupee } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { getMoneySources } from "@/lib/supabase/money";
import { MoneySource } from "@/lib/types";
import { TransactionModal } from "@/components/money/TransactionModal";

export function GlobalFAB() {
  const [open, setOpen] = useState(false);
  const [isTxModalOpen, setIsTxModalOpen] = useState(false);
  const [sources, setSources] = useState<MoneySource[]>([]);
  const [loadingSources, setLoadingSources] = useState(false);
  const router = useRouter();
  const { user } = useAuth();

  const loadSources = useCallback(async () => {
    if (!user) return;
    setLoadingSources(true);
    try {
      const data = await getMoneySources(user.id);
      setSources(data);
    } catch (error) {
      console.error("Failed to load money sources for quick transaction:", error);
    } finally {
      setLoadingSources(false);
    }
  }, [user]);

  useEffect(() => {
    if (open && sources.length === 0 && user && !loadingSources) {
      loadSources();
    }
  }, [open, sources.length, user, loadingSources, loadSources]);

  const handleNewCheckIn = () => {
    setOpen(false);
    router.push("/check-in");
  };

  const handleNewTransaction = async () => {
    setOpen(false);
    if (sources.length === 0 && user) {
      await loadSources();
    }
    setIsTxModalOpen(true);
  };

  const handleTransactionSuccess = () => {
    window.dispatchEvent(new CustomEvent("lifesync:transaction-saved"));
    loadSources();
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/25 backdrop-blur-[1px] transition-opacity"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="lifesync-global-fab fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-50 flex flex-col items-end gap-2.5">
        {open && (
          <div
            role="menu"
            aria-label="Quick actions"
            className="flex flex-col items-end gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150"
          >
            <button
              type="button"
              role="menuitem"
              onClick={handleNewTransaction}
              className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-md transition-transform active:scale-95"
            >
              <span>New Transaction</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/12 text-primary">
                <IndianRupee className="h-4 w-4" />
              </span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={handleNewCheckIn}
              className="flex min-h-[44px] items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-md transition-transform active:scale-95"
            >
              <span>New Check-in</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/12 text-primary">
                <CalendarCheck className="h-4 w-4" />
              </span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? "Close quick actions" : "Open quick actions"}
          aria-expanded={open}
          className={cn(
            "flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-all duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            open && "rotate-45 bg-foreground text-background"
          )}
        >
          <Plus className="h-6 w-6" />
        </button>
      </div>

      {user && (
        <TransactionModal
          isOpen={isTxModalOpen}
          onClose={() => setIsTxModalOpen(false)}
          userId={user.id}
          sources={sources}
          onSuccess={handleTransactionSuccess}
        />
      )}
    </>
  );
}
