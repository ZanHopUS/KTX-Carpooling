import {test,expect} from '@playwright/test';
import {fixtureUser,deleteFixtureUsers,owner,checked} from '../support/local-stack.mjs';
import {randomUUID} from 'node:crypto';

test('browser MVP journey: upload, admin approval, vehicle, trip, request, completion and rating',async({browser})=>{
  test.setTimeout(180000);
  const users=[];
  const contexts=[];
  let tripId='';
  let locationId='';let routeId='';
  try{
    for(const name of ['journey-admin','journey-driver','journey-passenger'])users.push(await fixtureUser(name,name==='journey-admin'));
    const [,driver,passenger]=users;
    const pages=[];
    for(const user of users){
      console.log('UAT: sign in '+user.email.split('@')[0].replace(/-[^-]+$/,''));
      const context=await browser.newContext();contexts.push(context);const page=await context.newPage();pages.push(page);
      await page.goto('/login');await page.locator('input[type=email]').fill(user.email);await page.locator('input[type=password]').fill(user.password);
      await page.getByRole('button',{name:/Đăng nhập/}).click();await expect(page).toHaveURL(/\/dashboard$/);
    }
    const [adminPage,driverPage,passengerPage]=pages;
    for(const [index,user] of [driver,passenger].entries()){
      console.log('UAT: submit verification '+index);
      const page=pages[index+1];
      await page.goto('/profile/verify',{waitUntil:'domcontentloaded'});
      await expect(page.getByRole('heading',{name:'Xác minh thẻ KTX',exact:true})).toBeVisible();
      await page.getByLabel('Mã số sinh viên').fill('UAT'+randomUUID().slice(0,8));
      await page.locator('select[name=dormArea]').selectOption('KHU_A');
      await page.locator('select[name=dormBuilding]').selectOption('A1');
      await page.getByLabel('Ảnh thẻ KTX').setInputFiles('public/Logo.png');
      await page.getByRole('button',{name:'Gửi hồ sơ xác minh',exact:true}).click();
      await expect(page.getByRole('status').filter({hasText:'Hồ sơ đã được gửi'})).toBeVisible();
      await adminPage.goto('/admin/verifications');
      console.log('UAT: review verification '+index);
      // Use the exact fixture email to identify the review form, independent of card styling.
      const review=adminPage.locator('form').filter({has:adminPage.locator('input[name=documentId]')});
      await expect(adminPage.getByText(user.email,{exact:false})).toBeVisible();
      const document=checked(await owner.from('document_verifications').select('id').eq('user_id',user.id).eq('status','pending').single());
      const form=review.filter({has:adminPage.locator('input[name=documentId][value="'+document.id+'"]')});
      await expect(form).toHaveCount(1);await form.getByRole('button',{name:'Lưu kết quả'}).click();
      await expect.poll(async()=>checked(await user.client.from('profiles').select('verification_status').eq('id',user.id).single()).verification_status).toBe('verified');
      await page.reload();await expect(page.getByText('Hồ sơ đã được xác minh.',{exact:false})).toBeVisible();
    }
    await driverPage.goto('/profile/vehicles');
    await driverPage.getByLabel('Biển số',{exact:true}).fill('UAT-'+randomUUID().slice(0,8));
    await driverPage.getByLabel('Hãng xe',{exact:true}).fill('Honda');
    await driverPage.getByLabel('Màu xe',{exact:true}).fill('Đen');
    await driverPage.getByRole('button',{name:'Thêm xe',exact:true}).click();
    await expect(driverPage.getByRole('status')).toContainText('Đã lưu');
    // A configured school/campus absent from hardcoded UI constants must remain searchable.
    const start=checked(await owner.from('locations').select('id').eq('area_code','KHU_A').single());
    locationId=checked(await owner.from('locations').insert({name:'Trường UAT độc lập',address:'Local test',area_code:'HCM_UATUNI',campus_name:'Cơ sở mới từ CSDL',institution_type:'university',is_active:true}).select('id').single()).id;
    routeId=checked(await owner.from('routes').insert({start_location_id:start.id,destination_location_id:locationId,travel_mode:'motorcycle',distance_meters:2500,duration_seconds:300,provider:'local_uat',status:'active'}).select('id').single()).id;
    await driverPage.goto('/trips/create');
    await driverPage.locator('#ct-date').fill(new Date(Date.now()+7*86400000).toISOString().slice(0,10));
    await driverPage.locator('#ct-time').fill('07:00');await driverPage.locator('#ct-area').selectOption('KHU_A');
    await driverPage.locator('#ct-building').selectOption('A1');await driverPage.locator('#ct-point').fill('Cổng UAT');
    await driverPage.locator('#ct-uni').selectOption('UATUNI');await driverPage.locator('#ct-campus').selectOption('0');
    await driverPage.getByRole('button',{name:'🚀 Đăng chuyến đi ngay',exact:true}).click();await expect(driverPage).toHaveURL(/\/history$/);
    tripId=checked(await driver.client.from('trips').select('id').eq('driver_id',driver.id).single()).id;
    await passengerPage.goto('/trips');
    await passengerPage.getByLabel('Ngày đi',{exact:true}).fill(new Date(Date.now()+7*86400000).toISOString().slice(0,10));
    await passengerPage.getByLabel('Giờ đón',{exact:true}).fill('07:00');
    await passengerPage.getByLabel('Khu KTX',{exact:true}).selectOption('KHU_A');
    await passengerPage.getByLabel('Trường',{exact:true}).selectOption('UATUNI');
    await passengerPage.getByLabel('Cơ sở',{exact:true}).selectOption('Cơ sở mới từ CSDL');
    await passengerPage.getByRole('button',{name:'Tìm chuyến',exact:true}).click();
    await expect(passengerPage).toHaveURL(/university=UATUNI/);
    const created=checked(await driver.client.from('trips').select('trip_date,departure_time,pickup_area,destination_university,destination_campus,status').eq('id',tripId).single());
    await expect(passengerPage.getByRole('status'),JSON.stringify({query:new URL(passengerPage.url()).search,trip:created})).toContainText('1 chuyến phù hợp');
    await passengerPage.getByRole('link',{name:'Xem chuyến',exact:true}).click();
    await expect(passengerPage).toHaveURL('/trips/'+tripId);
    await passengerPage.getByRole('button',{name:'Gửi yêu cầu ghép chuyến',exact:true}).click();
    await expect.poll(async()=>checked(await passenger.client.from('trip_requests').select('id').eq('trip_id',tripId)).length).toBe(1);
    await driverPage.goto('/requests');await driverPage.getByRole('button',{name:'Chấp nhận ghép chuyến',exact:true}).click();
    await expect.poll(async()=>checked(await driver.client.from('trips').select('status').eq('id',tripId).single()).status).toBe('full');
    await driverPage.goto('/trips/'+tripId+'/chat');
    await driverPage.getByRole('button',{name:'Bắt đầu chuyến',exact:true}).click();
    await driverPage.getByRole('button',{name:'Hoàn thành chuyến',exact:true}).click();
    await expect.poll(async()=>checked(await driver.client.from('trips').select('status').eq('id',tripId).single()).status).toBe('completed');
    await passengerPage.goto('/trips/'+tripId+'/chat');
    await passengerPage.getByLabel('Nhận xét',{exact:true}).fill('Hành trình UAT thành công');
    await passengerPage.getByRole('button',{name:'Gửi đánh giá',exact:true}).click();
    await expect(passengerPage.getByRole('status').filter({hasText:'Bạn đã gửi đánh giá'})).toBeVisible();
    const profile=checked(await driver.client.from('profiles').select('rating_count,completed_trip_count').eq('id',driver.id).single());
    expect(profile.rating_count).toBe(1);expect(profile.completed_trip_count).toBe(1);
  }finally{
    for(const context of contexts)await context.close().catch(()=>{});
    // Discover only rows owned by the fixture identities if an earlier UI step failed.
    const driver=users[1];
    if(driver){
      const trips=checked(await owner.from('trips').select('id').eq('driver_id',driver.id));
      for(const trip of trips){
        checked(await owner.from('trips').update({accepted_request_id:null,accepted_passenger_id:null}).eq('id',trip.id));
        for(const table of ['messages','ratings','trip_reports','cancellations','trip_requests'])checked(await owner.from(table).delete().eq('trip_id',trip.id));
        checked(await owner.from('notifications').delete().eq('related_trip_id',trip.id));checked(await owner.from('trips').delete().eq('id',trip.id));
      }
      checked(await owner.from('vehicles').delete().eq('owner_id',driver.id));
    }
    if(routeId)checked(await owner.from('routes').delete().eq('id',routeId));
    if(locationId)checked(await owner.from('locations').delete().eq('id',locationId));
    for(const user of users){
      const docs=checked(await owner.from('document_verifications').select('document_url').eq('user_id',user.id));
      checked(await owner.from('document_verifications').delete().eq('user_id',user.id));
      if(docs.length)checked(await owner.storage.from('verification_docs').remove(docs.map((d:{document_url:string})=>d.document_url)));
      checked(await owner.from('admin_actions').delete().eq('admin_id',user.id));checked(await owner.from('notifications').delete().eq('user_id',user.id));
    }
    await deleteFixtureUsers(users);
  }
});
