'use server';
import { getSession, actionError } from '@/lib/session';
import { UUID_PATTERN } from '@/lib/domain';
import { revalidatePath } from 'next/cache';

function refresh(tripId: string) {
  for (const path of ['/trips', '/requests', '/dashboard', '/history', '/notifications', '/trips/' + tripId, '/trips/' + tripId + '/chat']) revalidatePath(path);
}
export async function createTripRequestAction(formData: FormData) {
  const { supabase, user, error } = await getSession({ verified: true });
  if (!user) return { error: error! };
  const tripId = String(formData.get('tripId') || '');
  const time = String(formData.get('requestedPickupTime') || '');
  const message = String(formData.get('message') || '').trim();
  if (!UUID_PATTERN.test(tripId) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) || message.length > 1000) return { error: 'Thông tin yêu cầu không hợp lệ.' };
  const { error: rpcError } = await supabase.rpc('ktx_request_trip', { p_trip_id: tripId, p_pickup_time: time, p_message: message });
  if (rpcError) return { error: actionError(rpcError) };
  refresh(tripId);
  return { success: true, message: 'Đã gửi yêu cầu đi cùng. Theo dõi kết quả tại Yêu cầu.' };
}
async function respond(requestId: string, tripId: string, decision: string) {
  const { supabase, user, error } = await getSession({ verified: true });
  if (!user) return { error: error! };
  if (!UUID_PATTERN.test(requestId) || !UUID_PATTERN.test(tripId)) return { error: 'Yêu cầu không hợp lệ.' };
  const { error: rpcError } = await supabase.rpc('ktx_respond_request', { p_request_id: requestId, p_trip_id: tripId, p_decision: decision });
  if (rpcError) return { error: actionError(rpcError) };
  refresh(tripId);
  return { success: true };
}
export async function acceptTripRequestAction(requestId: string, tripId: string) { return respond(requestId, tripId, 'accepted'); }
export async function rejectTripRequestAction(requestId: string, tripId: string) { return respond(requestId, tripId, 'rejected'); }
export async function cancelTripRequestAction(requestId: string, tripId: string) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  if (!UUID_PATTERN.test(requestId) || !UUID_PATTERN.test(tripId)) return { error: 'Yêu cầu không hợp lệ.' };
  const { error: rpcError } = await supabase.rpc('ktx_cancel_request', { p_request_id: requestId, p_trip_id: tripId });
  if (rpcError) return { error: actionError(rpcError) };
  refresh(tripId);
  return { success: true };
}
