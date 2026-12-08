// Local rehearsal only: never accepts a remote connection or a database name.
import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {localStack} from '../tests/support/local-stack.mjs';

if(!localStack.url.startsWith('http://127.0.0.1:54321')&&!localStack.url.startsWith('http://localhost:54321'))throw new Error('Local stack required');
const container='supabase_db_ktx-carpooling';
const id=randomBytes(6).toString('hex'),database='ktx_restore_'+id;
const directory=resolve('.backups','restore-rehearsal',id);
mkdirSync(directory,{recursive:true});
function docker(args){return execFileSync('docker',args,{encoding:'utf8',maxBuffer:16*1024*1024,stdio:['ignore','pipe','pipe']});}
function sql(db,query){return docker(['exec',container,'psql','-X','-v','ON_ERROR_STOP=1','-U','postgres','-d',db,'-Atc',query]).trim();}
const snapshot=`select jsonb_build_object(
 'profiles',(select count(*) from public.profiles),'auth_users',(select count(*) from auth.users),
 'locations',(select count(*) from public.locations),'routes',(select count(*) from public.routes),
 'trips',(select count(*) from public.trips),'objects',(select count(*) from storage.objects),
 'functions',(select count(*) from pg_proc where pronamespace='public'::regnamespace and proname like 'ktx_%'),
 'policies',(select count(*) from pg_policies where schemaname in ('public','storage')),
 'reference_hash',(select md5(coalesce(string_agg(row_to_json(t)::text,E'\\n' order by t.id),'')) from public.routes t))::text;`;
let created=false;
try{
  // Keep the source idle: concurrent writes invalidate the before/after count comparison.
  const before=JSON.parse(sql('postgres',snapshot));
  if(before.auth_users||before.trips||before.objects)throw new Error('Finish and clean local UAT fixtures before taking this reference rehearsal snapshot.');
  const archive='/tmp/ktx-local-'+id+'.dump';
  docker(['exec',container,'pg_dump','-U','postgres','-d','postgres','--format=custom','--no-owner','--schema=public','--schema=auth','--schema=storage','--file='+archive]);
  const file=resolve(directory,'local-database.dump');
  docker(['cp',container+':'+archive,file]);
  docker(['exec',container,'createdb','-U','postgres','--template=template0',database]);created=true;
  sql(database,'drop schema public; create schema extensions; create extension "uuid-ossp" with schema extensions; create extension pgcrypto with schema extensions;');
  // Only the local superuser can replay default ACLs owned by Auth/Storage roles.
  docker(['exec',container,'pg_restore','-U','supabase_admin','--dbname='+database,'--exit-on-error','--no-owner',archive]);
  const restored=JSON.parse(sql(database,snapshot));
  if(JSON.stringify(before)!==JSON.stringify(restored))throw new Error('Restored database does not match source metadata and reference hash.');
  const report={scope:'LOCAL reference database, Auth/public/Storage metadata; not a production backup or Storage binary backup',
    verifiedAt:new Date().toISOString(),archiveSha256:createHash('sha256').update(readFileSync(file)).digest('hex'),before,restored,success:true};
  writeFileSync(resolve(directory,'verification.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify(report));
}catch(error){
  // pg_dump/restore output may name objects; keep full diagnostics in the ignored directory.
  writeFileSync(resolve(directory,'failure.log'),String(error.stderr||error.message));
  console.error('Local restore rehearsal failed; diagnostics: '+directory);process.exitCode=1;
}finally{
  // Only the randomly generated, verified-prefix scratch database can be dropped.
  if(created&&/^ktx_restore_[a-f0-9]{12}$/.test(database))docker(['exec',container,'dropdb','-U','postgres',database]);
}
