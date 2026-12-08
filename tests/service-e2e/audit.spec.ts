import {test,expect} from '@playwright/test';
import {fixtureUser,deleteFixtureUsers,owner,checked,localStack} from '../support/local-stack.mjs';
import {randomUUID} from 'node:crypto';

async function signIn(page: import('@playwright/test').Page, user: {email:string;password:string}) {
  await page.goto('/login');
  await page.locator('input[type=email]').fill(user.email);
  await page.locator('input[type=password]').fill(user.password);
  await page.getByRole('button',{name:'Đăng nhập',exact:true}).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test('profile validation and a failed connection preserve input and allow retry',async({page})=>{
  const user=await fixtureUser('audit-form');
  try {
    await signIn(page,user);await page.goto('/profile');
    await page.getByLabel('Họ và tên',{exact:true}).fill('Tên đang chỉnh sửa');
    await page.getByLabel('Số điện thoại',{exact:true}).fill('abcdefghi');
    await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
    await expect(page.getByRole('alert').filter({hasText:'số điện thoại hợp lệ'})).toBeVisible();
    await expect(page.getByLabel('Họ và tên',{exact:true})).toHaveValue('Tên đang chỉnh sửa');
    await expect(page.getByLabel('Số điện thoại',{exact:true})).toHaveValue('abcdefghi');
    await page.getByLabel('Số điện thoại',{exact:true}).fill('0901234567');
    await page.route('**/profile',route=>route.request().method()==='POST'?route.abort('failed'):route.continue());
    await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
    await expect(page.getByRole('alert').filter({hasText:'Nội dung vẫn được giữ lại'})).toBeVisible();
    await expect(page.getByRole('button',{name:'Lưu thay đổi',exact:true})).toBeEnabled();
    await expect(page.getByLabel('Họ và tên',{exact:true})).toHaveValue('Tên đang chỉnh sửa');
    await page.unroute('**/profile');
    await page.getByRole('button',{name:'Lưu thay đổi',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('Đã lưu thành công');
    await expect.poll(async()=>{const {data}=await user.client.from('profiles').select('full_name').eq('id',user.id).single();return data?.full_name;}).toBe('Tên đang chỉnh sửa');
  } finally {await deleteFixtureUsers([user]);}
});

test('verification buildings follow the selected dorm area and nested navigation remains active',async({page})=>{
  const user=await fixtureUser('audit-dorm');
  try {
    await signIn(page,user);await page.goto('/profile/verify');
    await page.locator('select[name=dormArea]').selectOption('KHU_A');
    await expect(page.locator('select[name=dormBuilding]')).toHaveValue('A1');
    await expect(page.locator('select[name=dormBuilding] option[value=B1]')).toHaveCount(0);
    await page.locator('select[name=dormBuilding]').selectOption('A15');
    await page.locator('select[name=dormArea]').selectOption('KHU_B');
    await expect(page.locator('select[name=dormBuilding]')).toHaveValue('B1');
    await page.emulateMedia({colorScheme:'dark'});await page.goto('/requests');
    const color=await page.locator('h1').evaluate(el=>getComputedStyle(el).color);
    expect(color).not.toBe('rgb(255, 255, 255)');
    await page.goto('/admin');await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/trips');
    await page.getByLabel('Mô tả nhu cầu bằng tiếng Việt',{exact:true}).fill('Mai đi HCMUS lúc 8 rưỡi, đón A15');
    await page.getByRole('button',{name:'Điền bộ lọc',exact:true}).click();
    await expect(page.getByLabel('Giờ đón',{exact:true})).toHaveValue('08:30');
    await expect(page.getByLabel('Khu KTX',{exact:true})).toHaveValue('KHU_A');
    await expect(page.getByLabel('Điểm đón',{exact:true})).toHaveValue('A15');
    for(const path of ['/api/ai/search','/api/ai/parse-intent']) {
      expect((await page.request.post(path,{data:'{broken',headers:{'Content-Type':'application/json'}})).status()).toBe(400);
      expect((await page.request.post(path,{data:{query:'   '}})).status()).toBe(400);
    }
    await page.setViewportSize({width:320,height:740});
    for(const path of ['/profile','/profile/verify','/requests','/history','/trips','/notifications']) {
      await page.goto(path);await expect(page.locator('h1').first()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),path).toBe(false);
    }
  } finally {await deleteFixtureUsers([user]);}
});

test('history only offers chat to the accepted passenger and selects the sent-request view',async({page,browser})=>{
  const users: Awaited<ReturnType<typeof fixtureUser>>[]=[];
  let tripId='',vehicleId='';const extra=await browser.newContext();
  try {
    for(const label of ['audit-driver','audit-accepted','audit-rejected'])users.push(await fixtureUser(label));
    const [driver,accepted,rejected]=users;
    for(const user of users)checked(await owner.from('profiles').update({verification_status:'verified',account_status:'active'}).eq('id',user.id));
    vehicleId=checked(await driver.client.from('vehicles').insert({owner_id:driver.id,vehicle_type:'motorbike',license_plate:'UAT-'+randomUUID().slice(0,8)}).select('id').single()).id;
    const locations=checked(await driver.client.from('locations').select('id,area_code'));
    const start=locations.find((l:{area_code:string})=>l.area_code==='KHU_A'),end=locations.find((l:{area_code:string})=>l.area_code==='HCMUS');
    const route=checked(await driver.client.from('routes').select('id').eq('start_location_id',start.id).eq('destination_location_id',end.id).single());
    tripId=checked(await driver.client.from('trips').insert({driver_id:driver.id,vehicle_id:vehicleId,route_id:route.id,pickup_location_id:start.id,trip_date:new Date(Date.now()+7*86400000).toISOString().slice(0,10),departure_time:'07:00',class_start_time:'08:00',class_end_time:'12:00',distance_meters_snapshot:1,duration_seconds_snapshot:1,price_snapshot:1,pickup_point:'Cổng kiểm thử lịch sử',destination_university:'HCMUS',payment_method:'CASH'}).select('id').single()).id;
    const acceptedRequest=checked(await accepted.client.rpc('ktx_request_trip',{p_trip_id:tripId,p_pickup_time:'07:00',p_message:'Kiểm thử chấp nhận'}));
    checked(await rejected.client.rpc('ktx_request_trip',{p_trip_id:tripId,p_pickup_time:'07:00',p_message:'Kiểm thử từ chối'}));
    checked(await driver.client.rpc('ktx_respond_request',{p_request_id:acceptedRequest,p_trip_id:tripId,p_decision:'accepted'}));
    await signIn(page,rejected);await page.goto('/history');
    await expect(page.getByRole('link',{name:'Chat / Đánh giá',exact:true})).toHaveCount(0);
    await expect(page.getByText('· Đã gửi yêu cầu ·',{exact:false})).toBeVisible();
    await page.goto('/requests');
    await expect(page.getByRole('button',{name:/Yêu cầu đã gửi/})).toHaveAttribute('aria-pressed','true');
    await page.goto('/trips/'+tripId);
    await expect(page.getByRole('navigation',{name:'Điều hướng chính'}).getByRole('link',{name:'Tìm chuyến',exact:true})).toHaveAttribute('aria-current','page');
    const acceptedPage=await extra.newPage();await signIn(acceptedPage,accepted);await acceptedPage.goto('/history');
    await expect(acceptedPage.getByRole('link',{name:'Chat / Đánh giá',exact:true})).toHaveAttribute('href','/trips/'+tripId+'/chat');
  } finally {
    await extra.close();
    if(tripId){
      checked(await owner.from('trips').update({accepted_request_id:null,accepted_passenger_id:null}).eq('id',tripId));
      checked(await owner.from('trip_requests').delete().eq('trip_id',tripId));
      checked(await owner.from('notifications').delete().eq('related_trip_id',tripId));
      checked(await owner.from('trips').delete().eq('id',tripId));
    }
    if(vehicleId)checked(await owner.from('vehicles').delete().eq('id',vehicleId));
    await deleteFixtureUsers(users);
  }
});


// Signup must save the school code (not a campus UUID/name), then complete the
// same email-confirmation callback used by the real website, using local mail.
test('student registration saves canonical school and dorm data and confirms email',async({page})=>{
  const email='uat-signup-'+randomUUID().slice(0,12)+'@student.hcmus.edu.vn';
  const password='Uat!'+randomUUID();let userId='';
  try {
    await page.goto('/register');
    await page.locator('#register-fullName').fill('Sinh viên đăng ký kiểm thử');
    await page.locator('#register-phone').fill('0901234567');
    await page.locator('#register-email').fill(email);
    await page.locator('#register-isUniDropdownOpen').fill('HCMUT');
    await page.getByRole('button',{name:/Bách khoa.*HCMUT/}).click();
    await page.locator('#register-selectedArea').selectOption('KHU_A');
    await page.locator('#register-dormBuilding').selectOption('A15');
    await page.getByRole('button',{name:/Tiếp tục sang tạo mật khẩu/}).click();
    await page.setViewportSize({width:320,height:740});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1)).toBe(false);
    await page.locator('#register-password').fill(password);
    await page.locator('#register-confirmPassword').fill(password);
    await page.getByRole('button',{name:/Hoàn tất Đăng ký/}).click();
    await expect(page).toHaveURL(/\/check-email$/);
    const profile=checked(await owner.from('profiles').select('id,university,dorm_area,dorm_building,role,verification_status').eq('email',email).single());
    userId=profile.id;expect(profile.university).toBe('HCMUT');expect(profile.dorm_area).toBe('KHU_A');expect(profile.dorm_building).toBe('A15');
    expect(profile.role).toBe('user');expect(profile.verification_status).toBe('unverified');
    let messageId='';
    await expect.poll(async()=>{
      const data=await(await page.request.get(localStack.mailpit+'/api/v1/messages')).json();
      messageId=data.messages?.find((m:{To?:{Address:string}[]})=>m.To?.some(recipient=>recipient.Address===email))?.ID||'';
      return Boolean(messageId);
    }).toBe(true);
    const mail=await(await page.request.get(localStack.mailpit+'/api/v1/message/'+messageId)).json();
    const links=[...String(mail.HTML||mail.Text||'').matchAll(/https?:\/\/[^\s"'<>]+/g)].map(m=>m[0].replaceAll('&amp;','&'));
    const link=links.find(value=>{const url=new URL(value);return ['localhost','127.0.0.1'].includes(url.hostname)&&url.pathname==='/auth/v1/verify'&&url.searchParams.get('type')==='signup';});
    expect(Boolean(link)).toBe(true);await page.goto(link!);await expect(page).toHaveURL(/\/dashboard$/);
  } finally {
    if(!userId){const {data}=await owner.from('profiles').select('id').eq('email',email).maybeSingle();userId=data?.id||'';}
    if(userId){checked(await owner.from('notifications').delete().eq('user_id',userId));checked(await owner.auth.admin.deleteUser(userId));}
  }
});
