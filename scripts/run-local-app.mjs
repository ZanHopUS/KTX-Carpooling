import {spawn} from 'node:child_process';
import {localStack} from '../tests/support/local-stack.mjs';

const env={...process.env,KTX_LOCAL_TEST:'1',NEXT_PUBLIC_SUPABASE_URL:localStack.url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:localStack.anon,NEXT_PUBLIC_SITE_URL:'http://localhost:3107',
    GEMINI_API_KEY:'',MESSENGER_PAGE_ACCESS_TOKEN:'',MESSENGER_VERIFY_TOKEN:''};
let stopping=false;
let child;
function run(args,onExit){
  child=spawn(process.execPath,['node_modules/next/dist/bin/next',...args],{stdio:'inherit',env});
  child.on('error',()=>process.exit(1));child.on('exit',onExit);
}
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>{stopping=true;child?.kill(signal);});
// Test immutable production assets rather than dev hot reload. Public Supabase
// configuration is built for localhost and never reused from the production build.
run(['build'],code=>{
  if(code||stopping){process.exit(code||0);return;}
  run(['start','--hostname','127.0.0.1','--port','3107'],exitCode=>process.exit(exitCode||0));
});
