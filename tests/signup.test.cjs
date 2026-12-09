const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs');
const {webcrypto}=require('node:crypto');globalThis.crypto=webcrypto;
const uri=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
const signupURL=uri(fs.readFileSync('functions/api/signup.js','utf8'));
const modules=Promise.all([import(signupURL),import(uri(fs.readFileSync('functions/api/unsubscribe.js','utf8').replace("'./signup.js'",JSON.stringify(signupURL))))]);
function kv(){const values=new Map();return {values,get:async k=>values.get(k)||null,put:async(k,v)=>values.set(k,v),delete:async k=>values.delete(k)}}
function request(data,origin='https://fitnessfindshq.com'){return new Request('https://fitnessfindshq.com/api/signup',{method:'POST',headers:{Origin:origin,'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams(data)})}
test('signup requires consent and trusted origin, handles quota failures, and supports private removal',async()=>{
 const [s,u]=await modules;const db=kv();const env={FITNESS_SIGNUPS:db};
 assert.equal((await s.onRequestPost({request:request({email:'reader@example.test'}),env})).status,400);assert.equal(db.values.size,0);
 assert.equal((await s.onRequestPost({request:request({email:'reader@example.test',consent:'yes'},'https://other.test'),env})).status,403);
 assert.equal((await s.onRequestPost({request:request({email:'reader@example.test',consent:'yes'}),env:{}})).status,503);
 const response=await s.onRequestPost({request:request({email:'reader@example.test',consent:'yes'}),env});const html=await response.text();assert.equal(response.status,200);assert.match(html,/No email has been sent/);assert.doesNotMatch(html,/reader@example/);assert.equal(db.values.size,2);
 const token=html.match(/token=([a-f0-9]{32})/)[1];const url='https://fitnessfindshq.com/api/unsubscribe?token='+token;
 await u.onRequestGet({request:new Request(url)});assert.equal(db.values.size,2,'GET must not unsubscribe');
 const duplicate=await s.onRequestPost({request:request({email:'READER@example.test',consent:'yes'}),env});assert.match(await duplicate.text(),/already recorded/);assert.equal(db.values.size,2);
 assert.equal((await u.onRequestPost({request:new Request(url,{method:'POST',headers:{Origin:'https://other.test'}}),env})).status,403);assert.equal(db.values.size,2);
 assert.equal((await u.onRequestPost({request:new Request(url,{method:'POST',headers:{Origin:'https://fitnessfindshq.com'}}),env})).status,200);assert.equal(db.values.size,0);
 const failing={get:async()=>null,put:async()=>{throw Error('free quota exhausted')}};
 const failure=await s.onRequestPost({request:request({email:'reader@example.test',consent:'yes'}),env:{FITNESS_SIGNUPS:failing}});assert.equal(failure.status,503);assert.doesNotMatch(await failure.text(),/Your signup request is saved/);
 assert.equal((await s.onRequestPost({request:request({email:'reader@example.test',consent:'yes',website:'spam'}),env})).status,400);
 assert.equal((await s.onRequestPost({request:request({email:'x'.repeat(3000),consent:'yes'}),env})).status,413);
});
