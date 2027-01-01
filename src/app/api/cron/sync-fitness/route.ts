import { NextRequest, NextResponse } from 'next/server';
import { fitnessService } from '@/lib/google-fit/service';
import { createClient } from '@/lib/supabase/server';

export async function GET(_req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        const tokens = await fitnessService.getStoredTokens(user.id);
        if (!tokens) {
            return NextResponse.json({ success: false, connected: false });
        }

        await fitnessService.syncDailyData(user.id);
        return NextResponse.json({ success: true, connected: true });
    } catch (error) {
        console.error("Sync error:", error);
        return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
    }
}
