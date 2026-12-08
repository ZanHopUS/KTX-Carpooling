import {test,expect} from '@playwright/test';
import {owner,fixtureUser,deleteFixtureUsers,localStack} from '../support/local-stack.mjs';

test('real Auth recovery email and PKCE callback let an admin change password and sign in',async({page,request})=>{
  const user=await fixtureUser('recovery',true);
  try{
    await page.goto('/forgot-password');
    await page.getByRole('textbox',{name:'Email',exact:true}).fill(user.email);
    await page.getByRole('button',{name:'Gửi liên kết',exact:true}).click();
    await expect(page.getByRole('status')).toContainText('liên kết đặt lại mật khẩu');
    let messageId='';
    await expect.poll(async()=>{
      const response=await request.get(localStack.mailpit+'/api/v1/messages');
      const data=await response.json();
      const mail=data.messages?.find((m:{To?:{Address:string}[]})=>m.To?.some(recipient=>recipient.Address===user.email));
      messageId=mail?.ID||'';return Boolean(messageId);
    },{timeout:15000}).toBe(true);
    const mail=await(await request.get(localStack.mailpit+'/api/v1/message/'+messageId)).json();
    const html=String(mail.HTML||mail.Text||'');
    const links=[...html.matchAll(/https?:\/\/[^\s"'<>]+/g)].map(m=>m[0].replaceAll('&amp;','&'));
    const link=links.find(value=>{const url=new URL(value);return ['localhost','127.0.0.1'].includes(url.hostname)&&url.pathname==='/auth/v1/verify'&&url.searchParams.get('type')==='recovery';});
    expect(Boolean(link)).toBe(true);
    // Same page/context preserves the HttpOnly PKCE verifier cookie created by the action.
    await page.goto(link!);
    await expect(page).toHaveURL(/\/reset-password$/);
    const password='Uat-new-'+crypto.randomUUID();
    await page.getByLabel('Mật khẩu mới',{exact:true}).fill(password);
    await page.getByLabel('Nhập lại mật khẩu',{exact:true}).fill(password);
    await page.getByRole('button',{name:'Đổi mật khẩu',exact:true}).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.locator('input[type=email]').fill(user.email);
    await page.locator('input[type=password]').fill(password);
    await page.getByRole('button',{name:/Đăng nhập/}).click();
    await expect(page).toHaveURL(/\/dashboard$/);
    await page.goto('/admin');
    await expect(page.getByRole('heading',{name:'Quản trị KTX Carpooling',exact:true})).toBeVisible();
    const oldLogin=await user.client.auth.signInWithPassword({email:user.email,password:user.password});
    expect(Boolean(oldLogin.error)).toBe(true);
  }finally{
    await owner.from('admin_actions').delete().eq('admin_id',user.id);
    await deleteFixtureUsers([user]);
  }
});
