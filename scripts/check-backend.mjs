// Read-only schema probe. Never prints credentials or user records.
import { existsSync } from 'node:fs';
if (existsSync('.env.local')) process.loadEnvFile('.env.local');
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) { console.error('Missing Supabase environment configuration'); process.exit(1); }
const columns = {
  profiles: 'id,role,account_status,verification_status,average_rating',
  trips: 'id,trip_date,departure_time,status,accepted_passenger_id,accepted_request_id,available_seats,date,pickup_time',
  trip_requests: 'id,trip_id,passenger_id,message,status,responded_at,responded_by',
  document_verifications: 'id,user_id,document_type,document_url,status,rejection_reason',
  vehicles: 'id,owner_id,license_plate,is_active,verification_status',
  notifications: 'id,user_id,title,content,related_trip_id,is_read',
  trip_reports: 'id,trip_id,reporter_id,reported_user_id,reason,status',
  messages: 'id,trip_id,sender_id,content,created_at',
};
const results = await Promise.all(Object.entries(columns).map(async ([table, select]) => {
  try {
    const response = await fetch(`${url}/rest/v1/${table}?select=${select}&limit=0`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(12000),
    });
    const body = await response.json();
    return { table, status: response.status, code: body?.code ?? null };
  } catch (error) { return { table, status: 'unreachable', code: error.cause?.code || error.name }; }
}));
console.log(JSON.stringify({ checkedAt: new Date().toISOString(), mode: 'GET only, no rows', results }, null, 2));
if (results.some(r => r.status !== 200)) process.exitCode = 1;
