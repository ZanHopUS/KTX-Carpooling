import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {owner,guest,fixtureUser,checked,deleteFixtureUsers} from '../support/local-stack.mjs';

test('real local services: private upload, admin review, competing requests, Realtime and completed trip', {timeout:90000},async t=>{
  const users=[];let tripId;let vehicleId;let path;let documentId;
  try{
    for(const label of ['admin','driver','passenger','other'])users.push(await fixtureUser(label,label==='admin'));
    const [admin,driver,passenger,other]=users;
    await t.test('Auth creates a non-privileged profile and unverified trips are denied',async()=>{
      const profile=checked(await driver.client.from('profiles').select('role,verification_status').eq('id',driver.id).single());
      assert.equal(profile.role,'user');assert.equal(profile.verification_status,'unverified');
      const denied=await driver.client.rpc('ktx_request_trip',{p_trip_id:randomUUID(),p_pickup_time:'07:00',p_message:''});assert.ok(denied.error);
    });
    await t.test('Storage upload stays private; admin review updates canonical verification',async()=>{
      path=driver.id+'/'+randomUUID()+'.png';
      checked(await driver.client.storage.from('verification_docs').upload(path,readFileSync('public/Logo.png'),{contentType:'image/png'}));
      assert.ok((await other.client.storage.from('verification_docs').download(path)).error);
      checked(await driver.client.rpc('ktx_submit_document',{p_path:path,p_student_id:'UAT001',p_area:'KHU_A',p_building:'A1'}));
      const doc=checked(await admin.client.from('document_verifications').select('id').eq('user_id',driver.id).eq('status','pending').single());documentId=doc.id;
      const signed=checked(await admin.client.storage.from('verification_docs').createSignedUrl(path,60));
      assert.equal((await fetch(signed.signedUrl)).status,200);
      checked(await admin.client.rpc('ktx_review_document',{p_document_id:documentId,p_approve:true,p_note:'Local UAT'}));
      for(const user of [passenger,other])checked(await owner.from('profiles').update({account_status:'active',verification_status:'verified'}).eq('id',user.id));
    });
    await t.test('real REST insert derives route price and labels',async()=>{
      const vehicle=checked(await driver.client.from('vehicles').insert({owner_id:driver.id,vehicle_type:'motorbike',license_plate:'UAT-'+randomUUID().slice(0,8)}).select('id').single());vehicleId=vehicle.id;
      const locations=checked(await driver.client.from('locations').select('id,area_code,campus_name'));
      const start=locations.find(l=>l.area_code==='KHU_A');const end=locations.find(l=>l.area_code==='HCMUS');
      const route=checked(await driver.client.from('routes').select('*').eq('start_location_id',start.id).eq('destination_location_id',end.id).single());
      const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
      const trip=checked(await driver.client.from('trips').insert({driver_id:driver.id,vehicle_id:vehicleId,route_id:route.id,pickup_location_id:start.id,
        trip_date:date,departure_time:'07:00',class_start_time:'08:00',class_end_time:'12:00',distance_meters_snapshot:1,duration_seconds_snapshot:1,price_snapshot:1,
        pickup_point:'UAT gate',pickup_area:'KHU_B',destination_university:'HCMUS',available_seats:1,payment_method:'CASH'}).select('*').single());
      tripId=trip.id;assert.equal(trip.price_snapshot,Math.max(5000,route.distance_meters*2));assert.equal(trip.pickup_area,'KHU_A');
    });
    let winner,loser;
    await t.test('two real concurrent accept requests leave exactly one passenger',async()=>{
      const requests=await Promise.all([passenger,other].map(async user=>({user,id:checked(await user.client.rpc('ktx_request_trip',{p_trip_id:tripId,p_pickup_time:'07:00',p_message:'Local UAT'}))})));
      const results=await Promise.all(requests.map(r=>driver.client.rpc('ktx_respond_request',{p_request_id:r.id,p_trip_id:tripId,p_decision:'accepted'})));
      assert.equal(results.filter(r=>!r.error).length,1);winner=requests[results.findIndex(r=>!r.error)].user;loser=requests.find(r=>r.user!==winner).user;
      const trip=checked(await driver.client.from('trips').select('available_seats,accepted_passenger_id,status').eq('id',tripId).single());
      assert.equal(trip.available_seats,0);assert.equal(trip.status,'full');assert.equal(trip.accepted_passenger_id,winner.id);
    });
    await t.test('real Realtime delivers a message; unrelated reads and forged sender are denied',async()=>{
      const {data:{session}}=await winner.client.auth.getSession();
      await winner.client.realtime.setAuth(session.access_token);
      const system=[];
      let markReady;const postgresReady=new Promise(resolve=>{markReady=resolve;});
      let resolveMessage;const delivered=new Promise(resolve=>{resolveMessage=resolve;});
      const channel=winner.client.channel('uat-'+tripId).on('system',{},payload=>{system.push({status:payload.status,message:payload.message});if(payload.extension==='postgres_changes'&&payload.status==='ok')markReady();}).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'trip_id=eq.'+tripId},payload=>resolveMessage(payload.new));
      await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Realtime subscribe timeout')),15000);channel.subscribe(status=>{if(status==='SUBSCRIBED'){clearTimeout(timer);resolve();}else if(status==='CHANNEL_ERROR'){clearTimeout(timer);reject(new Error('Realtime channel error'));}});});
      // A WebSocket join can precede the backend CDC listener on a fresh stack.
      let readyTimer;
      try{await Promise.race([postgresReady,new Promise((_,reject)=>{readyTimer=setTimeout(()=>reject(new Error('PostgreSQL subscription did not become ready')),20000);})]);}
      catch(error){await winner.client.removeChannel(channel);throw error;}finally{clearTimeout(readyTimer);}
      const timeout=setTimeout(()=>resolveMessage(null),15000);
      try{checked(await driver.client.from('messages').insert({trip_id:tripId,sender_id:driver.id,content:'Local UAT message'}));assert.equal(checked(await winner.client.from('messages').select('id').eq('trip_id',tripId)).length,1);const message=await delivered;assert.equal(message?.content,'Local UAT message','Realtime system: '+JSON.stringify(system));}finally{clearTimeout(timeout);await winner.client.removeChannel(channel);}
      assert.equal(checked(await loser.client.from('messages').select('id').eq('trip_id',tripId)).length,0);
      assert.ok((await winner.client.from('messages').insert({trip_id:tripId,sender_id:driver.id,content:'Forged'})).error);
      assert.ok((await guest().rpc('ktx_change_trip_status',{p_trip_id:tripId,p_status:'completed'})).error);
    });
    await t.test('completion, one-time rating, report resolution and audit work over real JWTs',async()=>{
      assert.ok((await driver.client.rpc('ktx_change_trip_status',{p_trip_id:tripId,p_status:'completed'})).error);
      for(const status of ['in_progress','completed'])checked(await driver.client.rpc('ktx_change_trip_status',{p_trip_id:tripId,p_status:status}));
      checked(await winner.client.rpc('ktx_rate_trip',{p_trip_id:tripId,p_to_user_id:driver.id,p_score:5,p_comment:'Local UAT'}));
      assert.ok((await winner.client.rpc('ktx_rate_trip',{p_trip_id:tripId,p_to_user_id:driver.id,p_score:5,p_comment:'Retry'})).error);
      const profile=checked(await driver.client.from('profiles').select('average_rating,rating_count,completed_trip_count').eq('id',driver.id).single());
      assert.equal(Number(profile.average_rating),5);assert.equal(profile.rating_count,1);assert.equal(profile.completed_trip_count,1);
      checked(await winner.client.rpc('ktx_report_trip',{p_trip_id:tripId,p_reason:'UAT report',p_description:'Local test only'}));
      const report=checked(await admin.client.from('trip_reports').select('id').eq('trip_id',tripId).single());
      assert.equal(checked(await driver.client.from('trip_reports').select('id').eq('id',report.id)).length,0);
      checked(await admin.client.rpc('ktx_review_report',{p_report_id:report.id,p_status:'resolved',p_note:'Resolved local UAT'}));
      assert.ok(checked(await admin.client.from('admin_actions').select('id').eq('target_id',report.id)).length>0);
    });
  }finally{
    if(tripId){
      checked(await owner.from('trips').update({accepted_request_id:null,accepted_passenger_id:null}).eq('id',tripId));
      for(const table of ['messages','ratings','trip_reports','cancellations','trip_requests'])checked(await owner.from(table).delete().eq('trip_id',tripId));
      checked(await owner.from('notifications').delete().eq('related_trip_id',tripId));
      checked(await owner.from('trips').delete().eq('id',tripId));
    }
    if(vehicleId)checked(await owner.from('vehicles').delete().eq('id',vehicleId));
    if(documentId)checked(await owner.from('document_verifications').delete().eq('id',documentId));
    if(path)checked(await owner.storage.from('verification_docs').remove([path]));
    for(const user of users){checked(await owner.from('admin_actions').delete().eq('admin_id',user.id));checked(await owner.from('notifications').delete().eq('user_id',user.id));}
    await deleteFixtureUsers(users);
  }
});
