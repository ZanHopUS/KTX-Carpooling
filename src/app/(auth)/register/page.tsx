import { createClient } from '@/utils/supabase/server';
import { getTripCatalog } from '@/lib/routeCatalog';
import { UNIVERSITIES } from '@/utils/constants';
import RegisterFormClient from './RegisterFormClient';

export default async function RegisterPage() {
  const supabase = await createClient();
  // Keep registration usable when the optional route catalog is unavailable.
  const catalog = await getTripCatalog(supabase).catch(() => []);
  // Profiles store a school code, never a dorm location ID or campus UUID.
  const universities = new Map(UNIVERSITIES.map(school => [String(school.id), { id: String(school.id), name: String(school.name) }]));
  for (const route of catalog) {
    if (!universities.has(route.university)) universities.set(route.university, { id: route.university, name: route.universityName });
  }
  return <RegisterFormClient universities={[...universities.values()]} />;
}
