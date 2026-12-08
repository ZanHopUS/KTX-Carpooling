import { requireSession } from '@/lib/session';
import { PageShell } from '@/components/PageShell';
import RequestsClient from './RequestsClient';
import { toAppRequest } from '@/lib/mappers/tripMapper';

export default async function RequestsPage() {
  const { supabase, user } = await requireSession();
  const [sent, received] = await Promise.all([
    supabase.from('trip_requests').select('*,trip:trips!trip_id(*,driver:profiles!driver_id(*))')
      .eq('passenger_id', user.id).order('created_at', { ascending: false }).limit(100),
    supabase.from('trip_requests').select('*,passenger:profiles!passenger_id(*),trip:trips!trip_id!inner(*)')
      .eq('trip.driver_id', user.id).order('created_at', { ascending: false }).limit(100),
  ]);
  if (sent.error || received.error) throw new Error('Không tải được yêu cầu ghép xe.');
  return <PageShell title="Quản lý yêu cầu ghép xe" description="Theo dõi tối đa 100 yêu cầu gần nhất ở mỗi vai trò: tài xế và hành khách.">
    <RequestsClient sentRequests={(sent.data || []).map(toAppRequest)} receivedRequests={(received.data || []).map(toAppRequest)} />
  </PageShell>;
}
