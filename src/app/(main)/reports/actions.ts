'use server';
import {getSession,actionError} from '@/lib/session';
import {UUID_PATTERN} from '@/lib/domain';
import {revalidatePath} from 'next/cache';
export async function reportTrip(formData:FormData){
  const {supabase,user,error}=await getSession();if(!user)return {error:error!};
  const trip=String(formData.get('trip')||''),reason=String(formData.get('reason')||'').trim(),description=String(formData.get('description')||'').trim();
  if(!UUID_PATTERN.test(trip)||reason.length<5||reason.length>200||description.length>2000)return {error:'Chọn chuyến và mô tả lý do ít nhất 5 ký tự.'};
  const {error:rpcError}=await supabase.rpc('ktx_report_trip',{p_trip_id:trip,p_reason:reason,p_description:description});
  if(rpcError)return {error:actionError(rpcError)};
  revalidatePath('/reports');return {success:true,message:'Đã gửi báo cáo đến quản trị viên.'};
}
