import { NextRequest, NextResponse } from 'next/server';
import { fitnessService } from '@/lib/google-fit/service';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    try {
        await fitnessService.syncDailyData(user.id);
        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Sync error:", error);
        return NextResponse.json({ error: 'Sync failed' }, { status: 500 });
    }
}
