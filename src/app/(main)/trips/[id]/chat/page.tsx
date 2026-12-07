import {requireSession} from '@/lib/session';
import {notFound,redirect} from 'next/navigation';
import {UUID_PATTERN} from '@/lib/domain';
import {toAppTripDTO} from '@/lib/mappers/tripMapper';
import {toAppProfile} from '@/lib/mappers/profileMapper';
import ChatClient from './ChatClient';
export default async function ChatPage({params}:{params:Promise<{id:string}>}){
  const {id}=await params;if(!UUID_PATTERN.test(id))notFound();
  const {supabase,user,profile}=await requireSession();
  const {data:row,error}=await supabase.from('trips').select('*').eq('id',id).single();
  if(error||!row)notFound();
  if(![row.driver_id,row.accepted_passenger_id].includes(user.id))redirect('/trips/'+id);
  const otherId=user.id===row.driver_id?row.accepted_passenger_id:row.driver_id;
  if(!otherId)redirect('/trips/'+id);
  const [other,messages,rating]=await Promise.all([
    supabase.from('profiles').select('*').eq('id',otherId).single(),
    supabase.from('messages').select('*').eq('trip_id',id).order('created_at',{ascending:false}).limit(200),
    supabase.from('ratings').select('id').eq('trip_id',id).eq('from_user_id',user.id).maybeSingle(),
  ]);
  if(other.error||messages.error||rating.error)throw new Error('Không tải được phòng chat.');
  return <div className="mx-auto max-w-3xl px-4"><ChatClient trip={toAppTripDTO(row)} currentUser={toAppProfile(profile)} otherUser={toAppProfile(other.data)} initialMessages={(messages.data||[]).reverse()} rated={!!rating.data}/></div>;
}
