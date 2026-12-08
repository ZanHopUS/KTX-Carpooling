import {spawn} from 'node:child_process';
import {localStack} from '../tests/support/local-stack.mjs';

const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev','--hostname','127.0.0.1','--port','3107'],{
  stdio:'inherit',env:{...process.env,KTX_LOCAL_TEST:'1',NEXT_PUBLIC_SUPABASE_URL:localStack.url,
    NEXT_PUBLIC_SUPABASE_ANON_KEY:localStack.anon,NEXT_PUBLIC_SITE_URL:'http://localhost:3107',
    GEMINI_API_KEY:'',MESSENGER_PAGE_ACCESS_TOKEN:'',MESSENGER_VERIFY_TOKEN:''},
});
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>process.exit(code||0));
