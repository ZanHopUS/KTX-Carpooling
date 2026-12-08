import { NextResponse } from 'next/server';

// Process health only. Database readiness is checked separately with an authenticated preflight.
export async function GET() {
  return NextResponse.json({
    service: 'ktx-carpooling',
    status: 'ok',
    commit: process.env.VERCEL_GIT_COMMIT_SHA || 'local',
  }, { headers: { 'Cache-Control': 'no-store' } });
}
