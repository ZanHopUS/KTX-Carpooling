import {test,expect} from '@playwright/test';
import {fixtureUser,deleteFixtureUsers,owner,checked} from '../support/local-stack.mjs';
import {randomUUID} from 'node:crypto';

test('two signed-in browsers receive trip chat over authenticated Realtime',async({browser})=>{
  const driver=await fixtureUser('chat-driver'),passenger=await fixtureUser('chat-passenger');
  const contexts=[await browser.newContext(),await browser.newContext()];
  let tripId='';let vehicleId='';
  try{
    for(const user of [driver,passenger])checked(await owner.from('profiles').update({account_status:'active',verification_status:'verified'}).eq('id',user.id));
    vehicleId=checked(await driver.client.from('vehicles').insert({owner_id:driver.id,vehicle_type:'motorbike',license_plate:'UAT-'+randomUUID().slice(0,8)}).select('id').single()).id;
    const locations=checked(await driver.client.from('locations').select('id,area_code'));
    const start=locations.find((l:{area_code:string})=>l.area_code==='KHU_A'),end=locations.find((l:{area_code:string})=>l.area_code==='HCMUS');
    const route=checked(await driver.client.from('routes').select('id').eq('start_location_id',start.id).eq('destination_location_id',end.id).single());
    tripId=checked(await driver.client.from('trips').insert({driver_id:driver.id,vehicle_id:vehicleId,route_id:route.id,pickup_location_id:start.id,
      trip_date:new Date(Date.now()+7*86400000).toISOString().slice(0,10),departure_time:'07:00',class_start_time:'08:00',class_end_time:'12:00',
      distance_meters_snapshot:1,duration_seconds_snapshot:1,price_snapshot:1,pickup_point:'UAT gate',destination_university:'HCMUS',payment_method:'CASH'}).select('id').single()).id;
    const requestId=checked(await passenger.client.rpc('ktx_request_trip',{p_trip_id:tripId,p_pickup_time:'07:00',p_message:'Local browser UAT'}));
    checked(await driver.client.rpc('ktx_respond_request',{p_request_id:requestId,p_trip_id:tripId,p_decision:'accepted'}));
    const pages=[await contexts[0].newPage(),await contexts[1].newPage()];
    for(const [index,user] of [driver,passenger].entries()){
      const page=pages[index];await page.goto('/login');
      await page.locator('input[type=email]').fill(user.email);await page.locator('input[type=password]').fill(user.password);
      await page.getByRole('button',{name:/Đăng nhập/}).click();await expect(page).toHaveURL(/\/dashboard$/);
      await page.goto('/trips/'+tripId+'/chat');
      await expect(page.getByRole('status')).toHaveText('Đã kết nối trực tiếp');
    }
    const text='Realtime browser UAT '+randomUUID();let socketReceived=false;
    // Reconnect so the observer is installed before the receiving socket joins.
    pages[1].on('websocket',socket=>socket.on('framereceived',frame=>{
      const payload=String(frame.payload);if(payload.includes('postgres_changes')&&payload.includes(text))socketReceived=true;
    }));
    await pages[1].reload();await expect(pages[1].getByRole('status')).toHaveText('Đã kết nối trực tiếp');
    await pages[0].getByRole('textbox',{name:'Tin nhắn',exact:true}).fill(text);
    await pages[0].getByRole('button',{name:'Gửi',exact:true}).click();
    await expect(pages[1].getByRole('log',{name:'Tin nhắn chuyến đi'})).toContainText(text,{timeout:10000});
    await expect.poll(()=>socketReceived,{timeout:10000}).toBe(true);
  }finally{
    for(const context of contexts)await context.close();
    if(tripId){
      checked(await owner.from('trips').update({accepted_request_id:null,accepted_passenger_id:null}).eq('id',tripId));
      checked(await owner.from('messages').delete().eq('trip_id',tripId));checked(await owner.from('notifications').delete().eq('related_trip_id',tripId));
      checked(await owner.from('trip_requests').delete().eq('trip_id',tripId));checked(await owner.from('trips').delete().eq('id',tripId));
    }
    if(vehicleId)checked(await owner.from('vehicles').delete().eq('id',vehicleId));
    for(const user of [driver,passenger])checked(await owner.from('notifications').delete().eq('user_id',user.id));
    await deleteFixtureUsers([driver,passenger]);
  }
});
