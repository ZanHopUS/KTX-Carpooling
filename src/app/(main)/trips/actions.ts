'use server';
import { getSession, actionError } from '@/lib/session';
import { isFutureDeparture, UUID_PATTERN } from '@/lib/domain';
import { DORM_BUILDINGS, UNIVERSITIES } from '@/utils/constants';
import { calculateSuggestedPrice } from '@/lib/pricing';
import { ensureDriverDependencies, toDbTripInsertPayload } from '@/lib/mappers/tripMapper';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';

export async function createTripAction(formData: FormData) {
  const { supabase, user, error } = await getSession({ verified: true });
  if (!user) return { error: error! };
  const value = (name: string) => String(formData.get(name) || '').trim();
  const date = value('date'), pickupTime = value('pickupTime'), pickupArea = value('pickupArea');
  const pickupBuilding = value('pickupBuilding'), pickupPoint = value('pickupPoint');
  const destinationUniversity = value('destinationUniversity'), destinationCampus = value('destinationCampus') || null;
  const destinationBuilding = value('destinationBuilding') || null, notes = value('notes') || null;
  const paymentMethod = value('paymentMethod') || 'CASH', vehicleId = value('vehicleId');
  const university = UNIVERSITIES.find(u => u.id === destinationUniversity);
  const buildings = DORM_BUILDINGS[pickupArea as keyof typeof DORM_BUILDINGS] as readonly string[] | undefined;
  if (!isFutureDeparture(date, pickupTime) || !buildings?.includes(pickupBuilding) || !pickupPoint || pickupPoint.length > 200 ||
    !university || !destinationCampus || !(university.campuses as readonly string[]).includes(destinationCampus) ||
    !['CASH','BANK_TRANSFER'].includes(paymentMethod) || (notes?.length || 0) > 1000 || !UUID_PATTERN.test(vehicleId)) {
    return { error: 'Kiểm tra ngày giờ tương lai, điểm đón, trường/cơ sở và phương tiện.' };
  }
  try {
    const deps = await ensureDriverDependencies(supabase, user.id, pickupArea, destinationUniversity, destinationCampus, vehicleId);
    const { data: route, error: routeError } = await supabase.from('routes').select('distance_meters,duration_seconds').eq('id', deps.route_id).single();
    if (routeError || !route || route.distance_meters <= 0) return { error: 'Không tải được khoảng cách tuyến đường.' };
    const distanceKm = route.distance_meters / 1000;
    const payload = toDbTripInsertPayload(user.id, { date, pickupTime, pickupArea, pickupBuilding, pickupPoint, destinationUniversity, destinationCampus, destinationBuilding, distanceKm, suggestedPrice: calculateSuggestedPrice(distanceKm), availableSeats: 1, paymentMethod, notes }, deps);
    payload.duration_seconds_snapshot = route.duration_seconds;
    const { error: insertError } = await supabase.from('trips').insert(payload);
    if (insertError) return { error: actionError(insertError) };
  } catch (err) { return { error: err instanceof Error ? err.message : 'Không thể tạo chuyến đi.' }; }
  revalidatePath('/trips'); revalidatePath('/dashboard'); revalidatePath('/history');
  redirect('/history');
}
