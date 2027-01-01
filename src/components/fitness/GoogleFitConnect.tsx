"use client";

import { Button } from "@/components/ui/button";
import { Activity, CheckCircle } from "lucide-react";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleFitConnect() {
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    const checkConnection = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const { data } = await supabase
        .from("google_fit_tokens")
        .select("user_id")
        .eq("user_id", user.id)
        .single();

      setIsConnected(!!data);
      setLoading(false);
    };

    checkConnection();
  }, []);

  const handleConnect = () => {
    window.location.href = "/api/auth/google-fit";
  };

  if (loading) return null;

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-sm">
      <div className="flex items-center gap-3 min-w-0">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Activity className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-foreground">Google Fit</h3>
          <p className="truncate text-xs text-muted-foreground">
            Sync steps &amp; activity data
          </p>
        </div>
      </div>

      {isConnected ? (
        <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
          <CheckCircle className="h-3.5 w-3.5" />
          Connected
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={handleConnect}
          className="h-9 shrink-0 rounded-xl text-xs"
        >
          Connect
        </Button>
      )}
    </div>
  );
}
