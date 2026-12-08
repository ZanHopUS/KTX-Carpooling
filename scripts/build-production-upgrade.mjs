import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const files=['20261121000000_v1_workflows.sql','20261207135641_existing_database_compatibility.sql'];
const body=files.map(file=>'-- '+file+'\n'+readFileSync('supabase/migrations/'+file,'utf8').replace(/^begin;\s*$/mi,'').replace(/^commit;\s*$/mi,'')).join('\n');
// No baseline, seed, user-data export or generated IDs in this upgrade.
const query=`begin;
set local lock_timeout='5s';
set local statement_timeout='60s';
do $$ begin
  if to_regclass('public.messages') is null or to_regclass('public.trips') is null then
    raise exception 'Unexpected production schema; rerun preflight.';
  end if;
  if exists(select 1 from public.trips) then
    raise exception 'New trips detected; review the transition before upgrading.';
  end if;
  if exists(select 1 from pg_proc where pronamespace='public'::regnamespace and proname like 'ktx_%') then
    raise exception 'MVP functions already installed; do not replay this upgrade.';
  end if;
end $$;
${body}
commit;
`;
mkdirSync('.backups/pre-mvp-20261207',{recursive:true});
writeFileSync('.backups/pre-mvp-20261207/upgrade.sql',query);
console.log('Prepared atomic upgrade: .backups/pre-mvp-20261207/upgrade.sql ('+Buffer.byteLength(query)+' bytes)');
