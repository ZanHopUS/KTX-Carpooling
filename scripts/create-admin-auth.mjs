// Creates an Auth account only. A reviewed owner SQL statement must grant role
// separately; user metadata can never grant admin privileges.
import {createClient} from '@supabase/supabase-js';
import {randomBytes} from 'node:crypto';

const email=process.argv[2]?.trim().toLowerCase();
if(!email||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email))throw new Error('Pass the explicitly requested admin email.');
const client=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  {auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
// No shared/default password, and no credential is printed or persisted.
const {data,error}=await client.auth.signUp({email,password:randomBytes(32).toString('base64url'),
  options:{data:{full_name:'Quản trị KTX Carpooling'},emailRedirectTo:'https://ktxcarpooling.vercel.app/auth/callback'}});
if(error){console.error(JSON.stringify({created:false,code:error.code,message:error.message}));process.exit(1);}
console.log(JSON.stringify({created:!!data.user,email,confirmationRequired:!data.session}));
if(data.session)await client.auth.signOut();
