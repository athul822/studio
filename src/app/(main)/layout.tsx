"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { BottomNav } from "@/components/layout/bottom-nav";
import { Loader2 } from "lucide-react";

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
      <div className="flex h-screen w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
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
  return (
    <AuthGuard>
      <div className="relative flex min-h-screen flex-col">
        <header className="sticky top-0 z-10 flex h-12 items-center justify-center bg-background/80 backdrop-blur-sm md:hidden">
            <div className="flex items-center gap-2 rounded-full bg-yellow-100 px-3 py-1 text-xs text-yellow-800 dark:bg-yellow-900/50 dark:text-yellow-300">
                <div className="h-2 w-2 rounded-full bg-yellow-500 animate-pulse"></div>
                Pending sync
            </div>
        </header>
        <main className="flex-1 bg-background pb-16 md:pb-0">{children}</main>
        <BottomNav />
      </div>
    </AuthGuard>
  );
}
