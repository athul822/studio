"use client";

import { Button } from "@/components/ui/button";
import { Activity, CheckCircle, Smartphone } from "lucide-react";
import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export function GoogleFitConnect() {
    const [isConnected, setIsConnected] = useState(false);
    const [loading, setLoading] = useState(true);
    const supabase = createClient();

    useEffect(() => {
        checkConnection();
    }, []);

    const checkConnection = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data } = await supabase
            .from('google_fit_tokens')
            .select('user_id')
            .eq('user_id', user.id)
            .single();

        setIsConnected(!!data);
        setLoading(false);
    };

    const handleConnect = () => {
        window.location.href = '/api/auth/google-fit';
    };

    if (loading) return null;

    return (
        <div className="flex items-center justify-between p-4 border rounded-xl bg-white shadow-sm">
            <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                    <Activity className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                    <h3 className="font-medium text-sm">Google Fit</h3>
                    <p className="text-xs text-slate-500">Sync steps & activity data</p>
                </div>
            </div>

            {isConnected ? (
                <div className="flex items-center gap-2 text-emerald-600 text-xs font-bold bg-emerald-50 px-3 py-1.5 rounded-full">
                    <CheckCircle className="h-3.5 w-3.5" />
                    CONNECTED
                </div>
            ) : (
                <Button size="sm" variant="outline" onClick={handleConnect} className="text-xs h-8">
                    Connect
                </Button>
            )}
        </div>
    );
}
