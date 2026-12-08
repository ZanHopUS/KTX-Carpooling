import { NextResponse } from 'next/server';
import { uploadDormCardAction } from '@/app/(main)/profile/actions';
export async function POST(request: Request) {
  if (Number(request.headers.get('content-length') || 0) > 3500 * 1024) {
    return NextResponse.json({ error: 'Ảnh tải lên quá lớn. Chọn ảnh không quá 3 MB.' }, { status: 413 });
  }
  try {
    const data = await request.formData();
    if (!data.has('dormCardFile') && data.has('dorm_card')) data.set('dormCardFile', data.get('dorm_card')!);
    const result = await uploadDormCardAction(data);
    return NextResponse.json(result, { status: 'error' in result ? 400 : 200 });
  } catch { return NextResponse.json({ error: 'Không thể xử lý hồ sơ.' }, { status: 400 }); }
}
