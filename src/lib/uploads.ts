export const DORM_CARD_MAX_BYTES = 3 * 1024 * 1024;

export async function validateDormCard(file: FormDataEntryValue | null): Promise<
  { error: string } | { file: File; mime: string; extension: string }
> {
  if (!(file instanceof File) || !file.size || file.size > DORM_CARD_MAX_BYTES) {
    return { error: 'Chọn ảnh JPEG, PNG hoặc WebP không quá 3 MB.' };
  }
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  const png = [137,80,78,71,13,10,26,10].every((v, i) => bytes[i] === v);
  const webp = String.fromCharCode(...bytes.slice(0,4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
  const mime = jpeg ? 'image/jpeg' : png ? 'image/png' : webp ? 'image/webp' : '';
  if (!mime || file.type !== mime) return { error: 'Định dạng ảnh không hợp lệ. Chỉ hỗ trợ JPEG, PNG, WebP.' };
  return { file, mime, extension: jpeg ? '.jpg' : png ? '.png' : '.webp' };
}
