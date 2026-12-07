import { NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { parseNaturalLanguageQuery } from '@/lib/ai';

export async function POST(request: Request) {
  try {
    const {user, error: userError} = await getSession();

    if (userError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const { query } = await request.json();
    if (!query || typeof query !== 'string' || query.length > 500) {
      return NextResponse.json({ error: 'Missing or invalid query' }, { status: 400 });
    }

    const parsedFilter = await parseNaturalLanguageQuery(query);
    return NextResponse.json({ success: true, filter: parsedFilter });
  } catch (error) {
    console.error('Error parsing AI intent:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
