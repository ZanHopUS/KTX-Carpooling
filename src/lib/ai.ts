import { localDate } from './domain';
import { DEFAULT_SCHOOLS, parseSearchText, sanitizeSearchIntent, type ParsedSearchIntent } from './searchIntent';
export type { ParsedSearchIntent } from './searchIntent';
/**
 * Gemini API / AI integration for KTX Carpooling (Section 14 in Project Report)
 * Converts natural language user queries into structured search filter objects.
 * Example input: "Mai mình học tiết 1 ở HCMUS, tìm giúp chuyến đón ở B2 khoảng 6 rưỡi"
 * Output: { date: "2026-09-18", pickup_building: "B2", pickup_time: "06:30", destination_school: "HCMUS" }
 */

export async function parseNaturalLanguageQuery(query: string, schools: readonly string[] = DEFAULT_SCHOOLS): Promise<ParsedSearchIntent> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { raw_query: query };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;

  if (apiKey && model && /^[a-zA-Z0-9.-]+$/.test(model)) {
    try {
      const todayStr = localDate();
      const prompt = `Bạn là trợ lý AI cho ứng dụng KTX Carpooling. Hãy phân tích câu tìm kiếm bằng tiếng Việt sau và trả về DUY NHẤT một chuỗi JSON chuẩn (không dùng markdown codeblock, không thêm văn bản giải thích):
{
  "date": "YYYY-MM-DD (nếu câu đề cập ngày mai/hôm nay/ngày cụ thể, hôm nay là ${todayStr})",
  "pickup_building": "Tên tòa KTX như A1, A2, B2, C1, D2...",
  "pickup_time": "HH:mm (giờ đón 24h, ví dụ 06:30, 07:00)",
  "destination_school": "${schools.join(' | ')}",
  "class_period": số_tiết_học_nếu_có
}

Câu tìm kiếm của sinh viên: "${trimmed}"`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          signal: AbortSignal.timeout(8000),
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return { ...parseSearchText(trimmed, schools), ...sanitizeSearchIntent(parsed, trimmed, schools) };
        }
      }
    } catch {
      console.warn("Gemini unavailable; using local search parsing.");
    }
  }

  return parseSearchText(trimmed, schools);
}
