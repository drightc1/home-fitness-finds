import {page} from './signup.js';
function tokenFrom(request){const token=new URL(request.url).searchParams.get('token')||'';return /^[a-f0-9]{32}$/.test(token)?token:null;}
export function onRequestGet({request}){
 const token=tokenFrom(request);
 if(!token)return page('Invalid removal link','<p>Use the private link provided when you signed up, or contact us using the address on our privacy page.</p>',400);
 return page('Remove your signup request',`<p>Press the button to remove the signup associated with this private link. Opening this page does not change anything.</p><form method="post" action="/api/unsubscribe?token=${token}"><button type="submit">Remove my signup</button></form>`);
}
export async function onRequestPost({request,env}){
 if(request.headers.get('Origin')!=='https://fitnessfindshq.com')return page('Request rejected','<p>Please use your private removal page.</p>',403);
 const token=tokenFrom(request);
 if(!token)return page('Invalid removal link','<p>Check your private removal link.</p>',400);
 if(!env.FITNESS_SIGNUPS)return page('Removal temporarily unavailable','<p>Please try again later.</p>',503);
 try{
  const raw=await env.FITNESS_SIGNUPS.get('signup:'+token);
  if(raw){const {email}=JSON.parse(raw);const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(email));const hash=[...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');await env.FITNESS_SIGNUPS.delete('email:'+hash);await env.FITNESS_SIGNUPS.delete('signup:'+token);}
  return page('Signup removed','<p>The signup associated with this link has been removed, or was already absent.</p>');
 }catch{return page('Removal temporarily unavailable','<p>We could not confirm removal. Please try again later.</p>',503);}
}
