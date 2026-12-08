import {NextResponse} from 'next/server';
import {verifyWebhookToken,verifyMessengerSignature} from '@/lib/messenger';
export async function GET(request:Request){
  const params=new URL(request.url).searchParams;
  if(await verifyWebhookToken(params.get('hub.mode')||'',params.get('hub.verify_token')||''))return new Response(params.get('hub.challenge')||'',{status:200});
  return NextResponse.json({error:'Forbidden'},{status:403});
}
export async function POST(request:Request){
  const secret=process.env.MESSENGER_APP_SECRET;
  if(!secret)return NextResponse.json({error:'Integration not configured'},{status:503});
  const body=await request.text();
  if(body.length>262144)return NextResponse.json({error:'Payload too large'},{status:413});
  if(!verifyMessengerSignature(body,request.headers.get('x-hub-signature-256')||'',secret))return NextResponse.json({error:'Forbidden'},{status:403});
  // V2 event dispatch is intentionally unavailable until account linking is configured.
  return NextResponse.json({error:'Messenger event processing not enabled'},{status:503});
}
