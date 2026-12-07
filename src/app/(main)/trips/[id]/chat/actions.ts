'use server';
import { getSession, actionError } from '@/lib/session';
import { UUID_PATTERN, validScore } from '@/lib/domain';
import { revalidatePath } from 'next/cache';
import type { TripStatus } from '@/types/database';

export async function sendMessageAction(tripId: string, content: string) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  if (!UUID_PATTERN.test(tripId) || !content.trim() || content.length > 2000) return { error: 'Tin nhắn cần có từ 1 đến 2000 ký tự.' };
  const { data: trip, error: tripError } = await supabase.from('trips').select('driver_id,accepted_passenger_id,status').eq('id', tripId).single();
  if (tripError || !trip || ![trip.driver_id, trip.accepted_passenger_id].includes(user.id) || !['full','in_progress','completed'].includes(trip.status)) return { error: 'Bạn không có quyền nhắn tin trong chuyến này.' };
  const { data, error: insertError } = await supabase.from('messages').insert({ trip_id: tripId, sender_id: user.id, content: content.trim() }).select('*').single();
  if (insertError) return { error: actionError(insertError) };
  return { success: true, message: data };
}
export async function updateTripStatusAction(tripId: string, newStatus: TripStatus) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  const status = newStatus.toLowerCase();
  if (!UUID_PATTERN.test(tripId) || !['in_progress','completed','cancelled'].includes(status)) return { error: 'Trạng thái không hợp lệ.' };
  const { error: rpcError } = await supabase.rpc('ktx_change_trip_status', { p_trip_id: tripId, p_status: status });
  if (rpcError) return { error: actionError(rpcError) };
  for (const path of ['/trips', '/dashboard', '/requests', '/history', '/trips/' + tripId, '/trips/' + tripId + '/chat']) revalidatePath(path);
  return { success: true };
}
export async function submitRatingAction(tripId: string, toUserId: string, stars: number, comment = '') {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  if (!UUID_PATTERN.test(tripId) || !UUID_PATTERN.test(toUserId) || !validScore(stars) || comment.length > 1000) return { error: 'Đánh giá không hợp lệ.' };
  const { error: rpcError } = await supabase.rpc('ktx_rate_trip', { p_trip_id: tripId, p_to_user_id: toUserId, p_score: stars, p_comment: comment });
  if (rpcError) return { error: actionError(rpcError) };
  revalidatePath('/trips/' + tripId + '/chat'); revalidatePath('/history'); revalidatePath('/profile');
  return { success: true };
}
