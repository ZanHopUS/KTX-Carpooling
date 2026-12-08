import { isCalendarDate, localDate } from './domain';
import { DORM_BUILDINGS, UNIVERSITIES } from '@/utils/constants';

export interface ParsedSearchIntent {
  date?: string;
  pickup_building?: string;
  pickup_time?: string;
  destination_school?: string;
  class_period?: number;
  raw_query: string;
}
export const DEFAULT_SCHOOLS: readonly string[] = UNIVERSITIES.map(school => school.id);
const buildings = new Set<string>(Object.values(DORM_BUILDINGS).flat());
const aliases: Record<string, string> = { UTE: 'HCMUTE', FPT: 'FPTU', NTT: 'NTTU' };
function schoolCode(value: string, schools: readonly string[]) {
  const code = value.trim().toUpperCase();
  const normalized = aliases[code] || code;
  return schools.includes(normalized) ? normalized : undefined;
}
export function sanitizeSearchIntent(value: unknown, query: string, schools = DEFAULT_SCHOOLS): ParsedSearchIntent {
  const result: ParsedSearchIntent = { raw_query: query };
  if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
  const data = value as Record<string, unknown>;
  if (typeof data.date === 'string' && isCalendarDate(data.date)) result.date = data.date;
  if (typeof data.pickup_time === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(data.pickup_time)) result.pickup_time = data.pickup_time;
  if (typeof data.pickup_building === 'string' && buildings.has(data.pickup_building.toUpperCase())) result.pickup_building = data.pickup_building.toUpperCase();
  if (typeof data.destination_school === 'string') {
    const school = schoolCode(data.destination_school, schools);
    if (school) result.destination_school = school;
  }
  if (typeof data.class_period === 'number' && Number.isInteger(data.class_period) && data.class_period >= 1 && data.class_period <= 20) result.class_period = data.class_period;
  return result;
}
export function parseSearchText(query: string, schools = DEFAULT_SCHOOLS, now = new Date()): ParsedSearchIntent {
  const result: ParsedSearchIntent = { raw_query: query };
  const hasWord = (word: string) => new RegExp('(^|[^\\p{L}\\p{N}])(?:' + word + ')(?=$|[^\\p{L}\\p{N}])', 'iu').test(query);
  if (hasWord('ngày\\s+mai|mai')) result.date = localDate(new Date(now.getTime() + 86400000));
  else if (hasWord('hôm\\s+nay|nay')) result.date = localDate(now);
  const explicitDate = query.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/);
  if (explicitDate) {
    const date = `${explicitDate[3]}-${explicitDate[2].padStart(2, '0')}-${explicitDate[1].padStart(2, '0')}`;
    if (isCalendarDate(date)) result.date = date;
  }
  for (const match of query.matchAll(/\b[A-Z][A-Z0-9]{1,19}\b/gi)) {
    const school = schoolCode(match[0], schools);
    if (school) { result.destination_school = school; break; }
  }
  for (const match of query.matchAll(/\b[A-E]\d{1,2}\b/gi)) {
    const building = match[0].toUpperCase();
    if (buildings.has(building)) { result.pickup_building = building; break; }
  }
  const time = query.match(/(?<![\p{L}\p{N}])([01]?\d|2[0-3])(?:\s*(?:h|:|giờ)\s*(rưỡi|[0-5]?\d)?|\s+(rưỡi))(?!\d)/iu);
  if (time) {
    const minutes = time[2] === 'rưỡi' || time[3] ? '30' : (time[2] || '00').padStart(2, '0');
    result.pickup_time = time[1].padStart(2, '0') + ':' + minutes;
  }
  return result;
}
