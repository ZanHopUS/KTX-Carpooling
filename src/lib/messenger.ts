import {createHmac,timingSafeEqual} from 'node:crypto';
export async function verifyWebhookToken(mode:string,token:string):Promise<boolean>{
  const configured=process.env.MESSENGER_VERIFY_TOKEN;
  if(!configured||mode!=='subscribe')return false;
  const a=Buffer.from(token),b=Buffer.from(configured);
  return a.length===b.length&&timingSafeEqual(a,b);
}
export function verifyMessengerSignature(body:string,signature:string,secret:string){
  if(!secret||!/^sha256=[a-f0-9]{64}$/.test(signature))return false;
  const expected=createHmac('sha256',secret).update(body).digest();
  return timingSafeEqual(expected,Buffer.from(signature.slice(7),'hex'));
}
export async function sendMessengerNotification(recipientId:string,message:string):Promise<boolean>{
  if(!recipientId||!message.trim())return false;
  // V2 account linking/dispatch is not enabled. Never report a message as sent.
  return false;
}
