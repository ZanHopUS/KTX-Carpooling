import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { parseNaturalLanguageQuery } from '@/lib/ai';
import { getTripCatalog } from '@/lib/routeCatalog';

export async function POST(request: Request) {
  try {
    const {user, supabase, error: userError} = await getSession();

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json().catch(() => null);
    const query = body?.query;
    if (typeof query !== 'string' || !query.trim() || query.length > 500) {
      return NextResponse.json({ error: 'Missing or invalid query' }, { status: 400 });
    }

    const catalog = await getTripCatalog(supabase);
    const parsedFilter = await parseNaturalLanguageQuery(query, [...new Set(catalog.map(route => route.university))]);
    return NextResponse.json({ success: true, filter: parsedFilter });
  } catch (error) {
    console.error('Error parsing AI intent:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
