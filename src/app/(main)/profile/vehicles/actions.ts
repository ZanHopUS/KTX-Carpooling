'use server';
import { getSession, actionError } from '@/lib/session';
import { UUID_PATTERN } from '@/lib/domain';
import { revalidatePath } from 'next/cache';

export async function createVehicle(formData: FormData) {
  const { supabase, user, error } = await getSession();
  if (!user) return { error: error! };
  const plate = String(formData.get('licensePlate') || '').trim().toUpperCase(), brand = String(formData.get('brand') || '').trim(), color = String(formData.get('color') || '').trim();
  const type = String(formData.get('vehicleType') || '');
  if (!/^[A-Z0-9. -]{5,20}$/.test(plate) || !brand || brand.length > 60 || color.length > 40 || !['motorbike','electric_motorbike'].includes(type)) return { error: 'Nhập biển số, hãng xe và loại xe hợp lệ.' };
  const { data: existing, error: checkError } = await supabase.from('vehicles').select('id').eq('owner_id',user.id).eq('license_plate',plate).limit(1);
  if (checkError) return { error: actionError(checkError) };
  if (existing?.length) return { error: 'Xe này đã được khai báo.' };
  const { error: insertError } = await supabase.from('vehicles').insert({ owner_id:user.id,vehicle_type:type,license_plate:plate,brand,color,is_active:true });
  if (insertError) return { error: actionError(insertError) };
  revalidatePath('/profile/vehicles');
  return { success:true, message:'Đã lưu xe. Trạng thái giấy tờ xe được hiển thị riêng với xác minh thẻ KTX.' };
}
export async function toggleVehicle(formData: FormData) {
  const { supabase,user,error } = await getSession();
  if (!user) return { error:error! };
  const id = String(formData.get('id') || '');
  if (!UUID_PATTERN.test(id)) return { error:'Xe không hợp lệ.' };
  const { data,error:updateError } = await supabase.from('vehicles').update({is_active:formData.get('active') === 'true'}).eq('id',id).eq('owner_id',user.id).select('id').single();
  if (updateError || !data) return { error:'Không thể cập nhật phương tiện.' };
  revalidatePath('/profile/vehicles');
  return {success:true};
}
