"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { BottomNav } from "@/components/layout/bottom-nav";
import { GlobalFAB } from "@/components/layout/global-fab";
import { appStorage } from "@/lib/capacitor/storage";
import { Loader2, Activity, BarChart2, Moon, Sun } from "lucide-react";

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  if (loading || !user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  return <>{children}</>;
}

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isDark, setIsDark] = useState(false);
  const { user } = useAuth();
  const lastSyncRef = useRef<number>(0);

  useEffect(() => {
    if (!user) return;

    const syncFitness = async () => {
      const now = Date.now();
      if (now - lastSyncRef.current < 60_000) return;
      lastSyncRef.current = now;

      try {
        const res = await fetch("/api/cron/sync-fitness", { cache: "no-store" });
        if (res.ok) {
          const body = await res.json();
          if (body?.success) {
            window.dispatchEvent(new CustomEvent("lifesync:fitness-synced"));
          }
        }
      } catch (error) {
        console.error("Background Google Fit sync failed:", error);
      }
    };

    syncFitness();

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        syncFitness();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("lifesync:app-resumed", syncFitness);
    window.addEventListener("lifesync:network-online", syncFitness);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("lifesync:app-resumed", syncFitness);
      window.removeEventListener("lifesync:network-online", syncFitness);
    };
  }, [user]);

  useEffect(() => {
    let active = true;
    const initTheme = async () => {
      const saved =
        (await appStorage.getItem("lifesync-theme")) ??
        localStorage.getItem("lifesync-theme");
      if (!active) return;
      const prefersDark =
        saved === "dark" ||
        (!saved && window.matchMedia("(prefers-color-scheme: dark)").matches);
      document.documentElement.classList.toggle("dark", prefersDark);
      setIsDark(prefersDark);
    };
    initTheme();
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle("dark", next);
    void appStorage.setItem("lifesync-theme", next ? "dark" : "light");
    setIsDark(next);
  };

  return (
    <AuthGuard>
      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col bg-background pt-[env(safe-area-inset-top)]">
        <header className="sticky top-0 z-30 flex h-12 items-center justify-between border-b border-border/70 bg-background/95 px-4 backdrop-blur-md">
          <Link href="/" className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-primary" />
            <span className="font-headline text-base font-bold tracking-tight text-foreground">
              LifeSync
            </span>
          </Link>

          <div className="flex items-center gap-1">
            <Link
              href="/fitness"
              aria-label="Fitness"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <Activity className="h-4 w-4" />
            </Link>
            <Link
              href="/analytics"
              aria-label="Analytics"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <BarChart2 className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))]">
          {children}
        </main>

        <GlobalFAB />
        <BottomNav />
      </div>
    </AuthGuard>
  );
}
