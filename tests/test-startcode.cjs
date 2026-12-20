// Browserproef startcode-melding ouderportaal (Playwright + Chrome, nagebootste server). Gebruik: node tests/test-startcode.cjs <map met index.html>
const {chromium}=require('playwright');const assert=require('node:assert/strict');const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=process.argv[2];
const srv=http.createServer((q,r)=>{const f=path.join(root,q.url.split('?')[0]==='/'?'index.html':q.url.split('?')[0]);fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':'text/html'});r.end(b)})}).listen(0);
(async()=>{const port=srv.address().port;const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
const errors=[];const log=[];
const ctx=await b.newContext({viewport:{width:360,height:800}});const p=await ctx.newPage();
p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const profiles=[{userId:'00000000-0000-0000-0000-000000000001',displayName:'Testleerling',kind:'student'}];
let pw='123456';
await p.route('https://xypezwwlgcfwedytirwx.supabase.co/**',async route=>{const u=route.request().url(),m=route.request().method(),body=route.request().postData()?JSON.parse(route.request().postData()):{},auth=route.request().headers()['authorization']||'';log.push(m+' '+u.replace(/^.*supabase\.co/,'')+' '+(body.action||'')+' '+auth);
 const j=(s,o)=>route.fulfill({status:s,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body:JSON.stringify(o)});
 if(m==='OPTIONS')return j(200,{});
 if(u.endsWith('/bio-progress-share')){
   if(body.action==='parentLogin')return body.password===pw?j(200,{parentEmail:'ouder@example.invalid',parentName:'Testouder',profiles,role:'viewer',accessToken:'tok1'}):j(401,{error:'Inloggen mislukt'});
   if(body.action==='parentSession')return j(200,{role:'viewer',parentEmail:'ouder@example.invalid',parentName:'Testouder',profiles});
   return j(200,{});
 }
 if(u.includes('/auth/v1/token')){assert.equal(body.email,'ouder@example.invalid');return body.password===pw?j(200,{access_token:body.password==='123456'?'tok2':'tok3',refresh_token:'r'}):j(400,{error:'invalid_grant'})}
 if(u.endsWith('/auth/v1/user')){assert.equal(m,'PUT');assert.equal(auth,'Bearer tok2');assert.equal(body.current_password,'123456');pw=body.password;return j(200,{id:'x'})}
 return j(404,{})});
const vis=sel=>p.isVisible(sel);
await p.goto('http://127.0.0.1:'+port+'/');await p.waitForSelector('#loginPanel:not([hidden])');
// 1 login met startcode
await p.fill('#email','ouder@example.invalid');await p.fill('#password','123456');await p.click('#loginForm button[type=submit]');
await p.waitForSelector('#profilePanel:not([hidden])');assert.ok(await vis('#startCodePanel'),'melding zichtbaar na startcode');assert.ok(!(await vis('#startCodeForm')));
await p.screenshot({path:require('node:os').tmpdir()+'/1-melding-360.png'});
// 2 herladen houdt melding
await p.reload();await p.waitForSelector('#profilePanel:not([hidden])');assert.ok(await vis('#startCodePanel'),'melding na herladen');
// 3 later
await p.click('#startCodeOpen');assert.ok(await vis('#startCodeForm'));await p.click('#scLater');assert.ok(!(await vis('#startCodeForm')));assert.ok(await vis('#startCodePanel'));
// 4 fouten
await p.click('#startCodeOpen');
await p.screenshot({path:require('node:os').tmpdir()+'/2-formulier-360.png'});
await p.fill('#scCurrent','123456');await p.fill('#scNew','abc');await p.fill('#scAgain','abc');await p.$eval('#startCodeForm',f=>f.requestSubmit());assert.equal(await p.$eval('#scNew',i=>i.validity.tooShort),true,'browser weigert te kort');assert.equal(await p.textContent('#scStatus'),'');
await p.fill('#scNew','nieuwwachtwoord');await p.fill('#scAgain','anders123');await p.$eval('#startCodeForm',f=>f.requestSubmit());assert.match(await p.textContent('#scStatus'),/niet gelijk/);
await p.fill('#scCurrent','654321');await p.fill('#scAgain','nieuwwachtwoord');await p.$eval('#startCodeForm',f=>f.requestSubmit());await p.waitForFunction(()=>/klopt niet/.test(document.getElementById('scStatus').textContent));
// 5 goed
await p.fill('#scCurrent','123456');await p.$eval('#startCodeForm',f=>f.requestSubmit());
await p.waitForSelector('#startCodePanel',{state:'hidden'});assert.match(await p.textContent('#status'),/gewijzigd/);
assert.equal(await p.evaluate(()=>sessionStorage.getItem('bio-parent-session-v1')),'tok3');assert.equal(await p.evaluate(()=>sessionStorage.getItem('bio_portal_start_code_v1')),'0');
await p.screenshot({path:require('node:os').tmpdir()+'/3-gewijzigd-360.png'});
await p.reload();await p.waitForSelector('#profilePanel:not([hidden])');assert.ok(!(await vis('#startCodePanel')),'geen melding na wijzigen');
// 6 uitloggen en inloggen met eigen wachtwoord
await p.click('#logout');await p.waitForSelector('#loginPanel:not([hidden])');assert.ok(!(await vis('#startCodePanel')));
await p.fill('#email','ouder@example.invalid');await p.fill('#password','nieuwwachtwoord');await p.click('#loginForm button[type=submit]');await p.waitForSelector('#profilePanel:not([hidden])');assert.ok(!(await vis('#startCodePanel')),'geen melding bij eigen wachtwoord');
// 7 voorbeeld
await p.click('#logout');await p.click('#demoButton');assert.ok(!(await vis('#startCodePanel')));
// 8 breed scherm
await p.setViewportSize({width:1200,height:800});
assert.deepEqual(errors.filter(e=>!/status of 400/.test(e)),[]);console.log('ALLE STAPPEN GESLAAGD');console.log(log.filter(l=>!l.startsWith('OPTIONS')).join('\n'));
await b.close();srv.close()})().catch(e=>{console.error('FOUT',e);process.exit(1)});
