// Generates reviewed reference locations/routes only; does not connect to Supabase.
import {writeFileSync} from 'node:fs';
import {UNIVERSITIES,DORM_AREAS} from '../src/utils/constants.ts';
const distances={
  KHU_A:{HCMUS:[18.5,2.5],HCMUT:[17,2],UIT:[1.5],USSH:[16.5,2.2],IU:[1.8],UEL:[3.5]},
  KHU_B:{HCMUS:[20,3.8],HCMUT:[18.5,3.2],UIT:[2.8],USSH:[18,3.5],IU:[2.9],UEL:[4.2]},
};
const q=value=>"'"+value.replaceAll("'","''")+"'";
let sql="-- Reference data from src/utils/constants.ts and the existing fallback distance matrix.\n-- Distances are estimates, not live motorcycle navigation. No user data.\nbegin;\n";
for(const area of DORM_AREAS) sql+="insert into public.locations(name,address,area_code,institution_type,is_active) select "+[area.name,'KTX ĐHQG-HCM',area.id,'dormitory'].map(q).join(',')+",true where not exists(select 1 from public.locations where area_code="+q(area.id)+");\n";
for(const uni of UNIVERSITIES.filter(u=>distances.KHU_A[u.id])) for(const [i,campus] of uni.campuses.entries()){
  sql+="insert into public.locations(name,address,area_code,campus_name,institution_type,is_active) select "+[uni.id+' · '+campus,campus,uni.id,campus,'university'].map(q).join(',')+",true where not exists(select 1 from public.locations where area_code="+q(uni.id)+" and campus_name="+q(campus)+");\n";
  for(const area of DORM_AREAS){
    const km=distances[area.id][uni.id][i];
    sql+="insert into public.routes(start_location_id,destination_location_id,travel_mode,distance_meters,duration_seconds,provider,status) select a.id,b.id,'motorcycle',"+Math.round(km*1000)+","+Math.round(km/30*3600)+",'reference_estimate','active' from (select id from public.locations where area_code="+q(area.id)+" order by created_at limit 1) a cross join (select id from public.locations where area_code="+q(uni.id)+" and campus_name="+q(campus)+" order by created_at limit 1) b on conflict(start_location_id,destination_location_id,travel_mode) do nothing;\n";
  }
}
sql+='commit;\n';
writeFileSync('supabase/seed.sql',sql);console.log('Generated seed for 2 dorm areas and 6 universities.');
