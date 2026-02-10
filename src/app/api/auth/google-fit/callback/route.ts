import { NextRequest, NextResponse } from 'next/server';
import { fitnessService } from '@/lib/google-fit/service';
import { createClient } from '@/lib/supabase/server';

export async function GET(req: NextRequest) {
    const searchParams = req.nextUrl.searchParams;
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
        return NextResponse.redirect(new URL('/settings?error=google_fit_auth_failed', req.url));
    }

    if (!code) {
        return NextResponse.redirect(new URL('/settings?error=no_code', req.url));
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
        return NextResponse.redirect(new URL('/login', req.url));
    }

    try {
        const tokens = await fitnessService.getTokens(code);
        await fitnessService.saveTokens(user.id, tokens);

        // Trigger an initial sync
        try {
            await fitnessService.syncDailyData(user.id);
        } catch (syncError) {
            console.error("Initial sync failed:", syncError);
            // Don't fail the auth flow just because sync failed
        }

        return NextResponse.redirect(new URL('/settings?success=google_fit_connected', req.url));
    } catch (err) {
        console.error('Error exchanging token:', err);
        return NextResponse.redirect(new URL('/settings?error=token_exchange_failed', req.url));
    }
}
