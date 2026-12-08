'use server';
import {getSession,actionError} from '@/lib/session';
import {UUID_PATTERN} from '@/lib/domain';
import {revalidatePath} from 'next/cache';
export async function manageAccount(formData:FormData){
  const {supabase,user,error}=await getSession({admin:true});if(!user)return {error:error!};
  const id=String(formData.get('userId')||''),status=String(formData.get('status')||''),note=String(formData.get('note')||'').trim();
  if(!UUID_PATTERN.test(id)||!['active','suspended'].includes(status)||note.length<5||note.length>1000)return {error:'Nhập tài khoản, trạng thái và lý do hợp lệ.'};
  const {error:rpcError}=await supabase.rpc('ktx_admin_account',{p_user_id:id,p_status:status,p_note:note});
  if(rpcError)return {error:actionError(rpcError)};
  revalidatePath('/admin/users');return {success:true};
}
export async function reviewReport(formData:FormData){
  const {supabase,user,error}=await getSession({admin:true});if(!user)return {error:error!};
  const id=String(formData.get('reportId')||''),status=String(formData.get('status')||''),note=String(formData.get('note')||'').trim();
  if(!UUID_PATTERN.test(id)||!['reviewing','resolved','rejected'].includes(status)||note.length<5||note.length>1000)return {error:'Nhập kết quả và phản hồi ít nhất 5 ký tự.'};
  const {error:rpcError}=await supabase.rpc('ktx_review_report',{p_report_id:id,p_status:status,p_note:note});
  if(rpcError)return {error:actionError(rpcError)};
  revalidatePath('/admin/reports');revalidatePath('/reports');return {success:true};
}
