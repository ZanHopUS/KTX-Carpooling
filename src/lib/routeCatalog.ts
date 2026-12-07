import type { SupabaseClient } from '@supabase/supabase-js';

export interface CatalogLocation { id: string; name: string; area_code: string | null; campus_name: string | null; is_active: boolean }
export interface CatalogRoute { id: string; start_location_id: string; destination_location_id: string; distance_meters: number; duration_seconds: number; status: string }
export interface TripRouteOption {
  routeId: string; pickupLocationId: string; pickupArea: string;
  university: string; universityName: string; campus: string;
  destinationCode: string; distanceKm: number; durationSeconds: number;
}

export function buildTripCatalog(locations: CatalogLocation[], routes: CatalogRoute[]): TripRouteOption[] {
  const byId = new Map(locations.filter(l => l.is_active).map(l => [l.id, l]));
  const aliases: Record<string, string> = { FPT: 'FPTU', UTE: 'HCMUTE', NTT: 'NTTU' };
  return routes.flatMap(route => {
    const start = byId.get(route.start_location_id), end = byId.get(route.destination_location_id);
    if (route.status !== 'active' || route.distance_meters <= 0 || route.duration_seconds <= 0 || !start || !end || !end.area_code || !end.campus_name) return [];
    const pickupArea = ({ KTX_A: 'KHU_A', KTX_B: 'KHU_B', KHU_A: 'KHU_A', KHU_B: 'KHU_B' } as Record<string, string>)[start.area_code || ''];
    if (!pickupArea) return [];
    const code = end.area_code.replace(/^(HCM|BD)_/, '').split('_')[0];
    return [{ routeId: route.id, pickupLocationId: start.id, pickupArea,
      university: aliases[code] || code, universityName: end.name, campus: end.campus_name,
      destinationCode: end.area_code, distanceKm: route.distance_meters / 1000, durationSeconds: route.duration_seconds }];
  });
}

export async function getTripCatalog(supabase: SupabaseClient): Promise<TripRouteOption[]> {
  const [locations, routes] = await Promise.all([
    supabase.from('locations').select('id,name,area_code,campus_name,is_active').eq('is_active', true),
    supabase.from('routes').select('id,start_location_id,destination_location_id,distance_meters,duration_seconds,status').eq('status', 'active'),
  ]);
  if (locations.error || routes.error) throw new Error('Không tải được danh sách tuyến đường.');
  return buildTripCatalog(locations.data || [], routes.data || []);
}
