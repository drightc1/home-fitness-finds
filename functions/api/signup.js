const SITE = 'https://fitnessfindshq.com';
const RETENTION = 365 * 86400;
const headers = {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'"};
export function page(title, message, status=200) {
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title} | Fitness Finds HQ</title><style>body{font:18px/1.6 system-ui;background:#091c2a;color:#f2faf8;margin:0}main{max-width:680px;margin:6vh auto;padding:24px}a{color:#a4f16b}button{padding:12px;font:inherit}input{max-width:100%}</style></head><body><main><h1>${title}</h1>${message}<p><a href="/assets/downloads/home-gym-buying-checklist.pdf">Download the free buying checklist (PDF)</a></p><p><a href="/">Home</a> · <a href="/privacy">Privacy</a></p></main></body></html>`,{status,headers});
}
async function digest(value) {
  const b = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value));
  return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export async function onRequestPost({request,env}) {
  if (request.headers.get('Origin') !== SITE) return page('Request rejected','<p>Please use the signup form on our website.</p>',403);
  if (!(request.headers.get('Content-Type')||'').startsWith('application/x-www-form-urlencoded')) return page('Invalid request','<p>Please use the website form.</p>',415);
  if (Number(request.headers.get('Content-Length')||0)>2048) return page('Request too large','<p>Please try again using the website form.</p>',413);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length>2048) return page('Request too large','<p>Please try again.</p>',413);
  const data=new URLSearchParams(raw);
  if (data.get('website')) return page('Request rejected','<p>Please try again using the website form.</p>',400);
  const email=(data.get('email')||'').trim().toLowerCase();
  if(email.length>254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email) || data.get('consent')!=='yes') return page('Check your signup','<p>Enter a valid email and check the optional email consent box to submit a signup request. You can download the checklist without signing up.</p>',400);
  if(!env.FITNESS_SIGNUPS) return page('Signup temporarily unavailable','<p>No signup has been saved. The free checklist is still available below.</p>',503);
  const kv=env.FITNESS_SIGNUPS;
  try {
    const ip=request.headers.get('CF-Connecting-IP');
    if(ip){
      const rateKey='rate:'+await digest(ip+new Date().toISOString().slice(0,10));
      if(await kv.get(rateKey)) return page('Please wait a minute','<p>Please wait before submitting again. The checklist is available below.</p>',429);
      await kv.put(rateKey,'1',{expirationTtl:60});
    }
    const key='email:'+await digest(email);
    if(await kv.get(key)) return page('Request already recorded','<p>A signup request for this address is already recorded. No new email has been sent. If this was not you, contact us using the address on our privacy page.</p>');
    const token=crypto.randomUUID().replaceAll('-','');
    const record={email,requestedAt:new Date().toISOString(),source:'website-checklist',consent:'Fitness Finds HQ buying guides and occasional gear updates',consentVersion:'2026-12-09',status:'single-opt-in-request',emailOwnershipVerified:false};
    await kv.put('signup:'+token,JSON.stringify(record),{expirationTtl:RETENTION});
    try { await kv.put(key,token,{expirationTtl:RETENTION}); }
    catch(error){ await kv.delete('signup:'+token); throw error; }
    return page('Your signup request is saved',`<p>Thanks for requesting Fitness Finds HQ buying guides and occasional gear updates. <strong>No email has been sent.</strong> Automatic email delivery is not enabled. Get your checklist below.</p><p>Save this private link to remove your signup request at any time: <a href="/api/unsubscribe?token=${token}">Manage or remove my signup</a>. Do not share the link.</p>`);
  } catch { return page('Signup temporarily unavailable','<p>We could not confirm your signup. Please try again later. The free checklist is still available below.</p>',503); }
}
export function onRequestGet(){return page('Email signup is paused','<p>The free checklist is available below. If you previously submitted a signup request, your private removal link still works.</p>');}
