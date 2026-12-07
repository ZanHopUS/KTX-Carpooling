import type { SupabaseClient } from '@supabase/supabase-js';
import type { Trip, TripRequest } from '@/types/database';
import { toAppProfile } from './profileMapper';

export interface DriverDependencies { vehicle_id: string; pickup_location_id: string; route_id: string }
export async function ensureDriverDependencies(supabase: SupabaseClient, userId: string, pickupArea: string, university: string, campus: string | null, vehicleId?: string): Promise<DriverDependencies> {
  let query = supabase.from('vehicles').select('id').eq('owner_id', userId).eq('is_active', true);
  if (vehicleId) query = query.eq('id', vehicleId);
  const { data: vehicle, error: vehicleError } = await query.limit(1).maybeSingle();
  if (vehicleError || !vehicle) throw new Error('Vui lòng khai báo và chọn xe của bạn tại Hồ sơ → Phương tiện.');
  const { data: locations, error: locationError } = await supabase.from('locations').select('id,name,area_code,campus_name').eq('is_active', true);
  if (locationError) throw new Error('Không tải được danh sách địa điểm.');
  const pickup = locations?.find(l => l.area_code === pickupArea || l.name.toLowerCase().includes('khu ' + (pickupArea === 'KHU_A' ? 'a' : 'b')));
  const destination = locations?.find(l => (l.area_code === university || l.name.toUpperCase().includes(university)) && (!campus || l.campus_name === campus || l.name.includes(campus)));
  if (!pickup || !destination) throw new Error('Tuyến này chưa có địa điểm chuẩn. Vui lòng chọn cơ sở khác hoặc liên hệ quản trị viên.');
  const { data: route, error: routeError } = await supabase.from('routes').select('id').eq('start_location_id', pickup.id).eq('destination_location_id', destination.id).eq('travel_mode', 'motorcycle').eq('status', 'active').maybeSingle();
  if (routeError || !route) throw new Error('Tuyến đường chưa được cấu hình. Vui lòng liên hệ quản trị viên.');
  return { vehicle_id: vehicle.id, pickup_location_id: pickup.id, route_id: route.id };
}
export function formatTimeForPostgres(time: string) { return time.length === 5 ? time + ':00' : time; }
export function toDbTripInsertPayload(userId: string, data: {
  date: string; pickupTime: string; pickupArea: string; pickupBuilding: string; pickupPoint: string;
  destinationUniversity: string; destinationCampus: string | null; destinationBuilding: string | null;
  distanceKm: number; suggestedPrice: number; availableSeats: number; paymentMethod: string; notes: string | null;
}, deps: DriverDependencies) {
  return {
    driver_id: userId, ...deps, trip_date: data.date, departure_time: formatTimeForPostgres(data.pickupTime),
    class_start_time: '07:00:00', class_end_time: '11:00:00',
    distance_meters_snapshot: Math.max(100, Math.round(data.distanceKm * 1000)),
    duration_seconds_snapshot: Math.max(60, Math.round(data.distanceKm / 30 * 3600)),
    price_snapshot: Math.round(data.suggestedPrice), currency: 'VND', status: 'open',
    date: data.date, pickup_time: data.pickupTime, pickup_area: data.pickupArea, pickup_building: data.pickupBuilding,
    pickup_point: data.pickupPoint, destination_university: data.destinationUniversity, destination_campus: data.destinationCampus,
    destination_building: data.destinationBuilding, distance_km: data.distanceKm, suggested_price: data.suggestedPrice,
    available_seats: 1, payment_method: data.paymentMethod, notes: data.notes,
  };
}
export function toAppTripDTO(row: Record<string, unknown>): Trip {
  const driver = row.driver || row.profiles;
  const status = String(row.status || 'open').toUpperCase();
  return {
    id: String(row.id), driver_id: String(row.driver_id),
    driver: driver && typeof driver === 'object' ? toAppProfile(driver as Record<string, unknown>) : undefined,
    date: String(row.trip_date || row.date || ''), pickup_time: String(row.departure_time || row.pickup_time || '').slice(0, 5),
    pickup_area: String(row.pickup_area || ''), pickup_building: String(row.pickup_building || ''),
    pickup_point: String(row.pickup_point || ''), destination_university: String(row.destination_university || ''),
    destination_campus: String(row.destination_campus || ''), destination_building: String(row.destination_building || ''),
    available_seats: Number(row.available_seats ?? 1), distance_km: Number(row.distance_meters_snapshot || 0) / 1000 || Number(row.distance_km || 0),
    suggested_price: Number(row.price_snapshot ?? row.suggested_price ?? 0),
    payment_method: row.payment_method === 'BANK_TRANSFER' ? 'BANK_TRANSFER' : 'CASH',
    notes: String(row.notes || row.note || ''), status: (status === 'FULL' ? 'ACCEPTED' : status) as Trip['status'], created_at: String(row.created_at || ''),
  };
}
export function toAppRequest(row: Record<string, unknown>): TripRequest {
  const trip = row.trip && typeof row.trip === 'object' ? toAppTripDTO(row.trip as Record<string, unknown>) : undefined;
  return {
    id: String(row.id), trip_id: String(row.trip_id), passenger_id: String(row.passenger_id),
    status: String(row.status).toUpperCase() as TripRequest['status'], trip,
    passenger: row.passenger && typeof row.passenger === 'object' ? toAppProfile(row.passenger as Record<string, unknown>) : undefined,
    requested_pickup_time: trip?.pickup_time || '', match_score: 0, message: String(row.message || ''), created_at: String(row.created_at || ''),
  };
}
