'use server';
import {getSession,actionError} from '@/lib/session';
import {UUID_PATTERN} from '@/lib/domain';
import {revalidatePath} from 'next/cache';
export async function markRead(formData:FormData) {
  const {supabase,user,error}=await getSession();if(!user)return {error:error!};
  const id=String(formData.get('id')||'');
  let query=supabase.from('notifications').update({is_read:true}).eq('user_id',user.id);
  if(id){if(!UUID_PATTERN.test(id))return {error:'Thông báo không hợp lệ.'};query=query.eq('id',id);}
  const {error:updateError}=await query;
  if(updateError)return {error:actionError(updateError)};
  revalidatePath('/notifications');return {success:true};
}
