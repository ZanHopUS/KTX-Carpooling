import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { safeNext } from '@/lib/domain';

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const { searchParams } = requestUrl;
  let origin = process.env.NEXT_PUBLIC_SITE_URL
    ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin
    : requestUrl.origin;
  // next start can expose its bind address in request.url. Never send browsers to 0.0.0.0.
  const host = request.headers.get('host') || '';
  if (!process.env.NEXT_PUBLIC_SITE_URL && ['0.0.0.0', '::', '[::]'].includes(requestUrl.hostname)
      && /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) {
    origin = requestUrl.protocol + '//' + host;
  }
  const code = searchParams.get('code');
  const next = safeNext(searchParams.get('next'));

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  // Return user to login with error if auth exchange fails
  return NextResponse.redirect(`${origin}/login?error=auth-callback-failed`);
}
