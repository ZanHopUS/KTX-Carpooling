import {readFileSync} from 'node:fs';
import {createClient} from '@supabase/supabase-js';
import {randomBytes} from 'node:crypto';

const status=JSON.parse(readFileSync('.backups/local-supabase/status.json','utf8').replace(/^\uFEFF/,''));
const endpoint=new URL(status.API_URL);
if(endpoint.protocol!=='http:'||!['localhost','127.0.0.1'].includes(endpoint.hostname)||endpoint.port!=='54321')throw new Error('Integration tests require the isolated local Supabase stack.');
export const localStack={url:endpoint.origin,anon:status.ANON_KEY,service:status.SERVICE_ROLE_KEY,mailpit:status.MAILPIT_URL};
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
export const owner=createClient(localStack.url,localStack.service,options);
export function guest(){return createClient(localStack.url,localStack.anon,options);}
export function checked(result){if(result.error)throw new Error(result.error.message);return result.data;}
export async function fixtureUser(label,admin=false){
  const email='uat-'+label+'-'+randomBytes(5).toString('hex')+'@student.hcmus.edu.vn';
  const password=randomBytes(24).toString('base64url');
  const {user}=checked(await owner.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{full_name:'UAT '+label}}));
  if(admin)checked(await owner.from('profiles').update({role:'admin',account_status:'active'}).eq('id',user.id));
  const client=guest();checked(await client.auth.signInWithPassword({email,password}));
  return {id:user.id,email,password,client};
}
export async function deleteFixtureUsers(users){
  // This helper only accepts IDs returned by fixtureUser, and never a wildcard.
  for(const user of users){await user.client.removeAllChannels();await user.client.auth.signOut();}
  for(const user of users)checked(await owner.auth.admin.deleteUser(user.id));
}
