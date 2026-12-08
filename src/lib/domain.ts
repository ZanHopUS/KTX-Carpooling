export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function localDate(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}
export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(parsed) && new Date(parsed).toISOString().slice(0, 10) === value;
}
export function isFutureDeparture(date: string, time: string, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) return false;
  const timestamp = Date.parse(date + 'T' + time.slice(0, 5) + ':00+07:00');
  return Number.isFinite(timestamp) && timestamp > now && new Date(timestamp + 7 * 3600000).toISOString().slice(0, 10) === date;
}
export function canTransition(from: string, to: string) {
  const transitions: Record<string, string[]> = { open: ['cancelled'], full: ['in_progress', 'cancelled'], in_progress: ['completed', 'cancelled'] };
  return transitions[from]?.includes(to) ?? false;
}
export function safeNext(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') && !/[\\\r\n]/.test(value) ? value : '/dashboard';
}
export function validScore(score: number) { return Number.isInteger(score) && score >= 1 && score <= 5; }
