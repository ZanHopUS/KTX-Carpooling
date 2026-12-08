import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/session';
import { parseNaturalLanguageQuery } from '@/lib/ai';
import { getTripCatalog } from '@/lib/routeCatalog';

export async function POST(req: NextRequest) {
  try {
    const {user, supabase, error: userError} = await getSession();

    if (userError || !user) {
      return NextResponse.json({ error: 'Bạn cần đăng nhập để sử dụng tính năng tìm kiếm AI.' }, { status: 401 });
    }
    const body = await req.json().catch(() => null);
    const query = body?.query;

    if (typeof query !== 'string' || !query.trim() || query.length > 500) {
      return NextResponse.json(
        { error: 'Vui lòng cung cấp nội dung tìm kiếm bằng văn bản.' },
        { status: 400 }
      );
    }

    const catalog = await getTripCatalog(supabase);
    const parsedIntent = await parseNaturalLanguageQuery(query, [...new Set(catalog.map(route => route.university))]);
    return NextResponse.json({ success: true, intent: parsedIntent });
  } catch (error) {
    console.error('API /api/ai/search error:', error);
    return NextResponse.json(
      { error: 'Không thể phân tích yêu cầu bằng AI. Vui lòng thử lại.' },
      { status: 500 }
    );
  }
}
