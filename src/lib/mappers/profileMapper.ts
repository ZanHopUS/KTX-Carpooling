import type { UserProfile } from '@/types/database';

export function toAppProfile(row: Record<string, unknown>): UserProfile {
  return {
    id: String(row.id), full_name: String(row.full_name || 'Sinh viên'), email: String(row.email || ''),
    phone: String(row.phone || ''), student_id: String(row.student_id || ''),
    university: String(row.university || ''), dorm_area: String(row.dorm_area || ''),
    dorm_building: String(row.dorm_building || ''),
    email_verified: false, // Email confirmation is read from Supabase Auth, never inferred from a profile.
    dorm_card_verified: String(row.verification_status || 'unverified').toUpperCase() as UserProfile['dorm_card_verified'],
    dorm_card_url: typeof row.dorm_card_url === 'string' ? row.dorm_card_url : undefined,
    rating: Number(row.average_rating || 0), average_rating: Number(row.average_rating || 0),
    completed_trip_count: Number(row.completed_trip_count || 0), cancelled_trip_count: Number(row.cancelled_trip_count || 0),
    role: row.role === 'admin' ? 'ADMIN' : 'USER',
    status: ['banned', 'suspended'].includes(String(row.account_status)) ? 'BLOCKED' : 'ACTIVE',
    created_at: String(row.created_at || ''),
  };
}
