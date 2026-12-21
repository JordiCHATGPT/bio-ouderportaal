import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
const html=readFileSync(new URL('../index.html',import.meta.url));
const fixture=JSON.parse(readFileSync(new URL('./fixture-167.json',import.meta.url),'utf8'));
fixture.summary.bookBRounds.unshift({"book":"B","roundId":"mixed-v136","when":"2026-12-09T20:00:00Z","stage":401,"scope":[401,404],"mode":"test","activity":"Proeftoets","score":1,"total":2,"items":[{"id":"B-t4-p1-v1","stage":401,"question":"Test skelet goed","answer":"goed","correct":"goed","good":true},{"id":"B-t4-p4-v1","stage":404,"question":"Test spieren fout","answer":"fout","correct":"goed","good":false}]});
const server=createServer((req,res)=>{res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});res.end(html)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
mkdirSync('test-screenshots',{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
const failures=[];
try {
 for(const [name,width,height] of [['phone',360,800],['tablet',768,1024],['desktop',1920,1080]]){
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:1});
  const page=await context.newPage();const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await context.route('**/*',async route=>{
   const req=route.request();
   if(req.url().startsWith(url+'/'))return route.continue();
   if(req.url().endsWith('/auth/v1/recover')){
    const headers={'access-control-allow-origin':url,'access-control-allow-headers':'apikey,content-type','access-control-allow-methods':'POST, OPTIONS'};
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
    assert.deepEqual(req.postDataJSON(),{email:'test@example.invalid'});
    return route.fulfill({status:200,json:{},headers});
   }
   if(!req.url().endsWith('/functions/v1/bio-progress-share'))return route.abort();
   const headers={'access-control-allow-origin':url,'access-control-allow-headers':'content-type, authorization','access-control-allow-methods':'POST, OPTIONS'};
   if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
   const body=req.postDataJSON();let data;
   if(body.action==='parentLogin')data={accessToken:'synthetic-token',parentEmail:'test@example.invalid',profiles:[fixture.profile]};
   else if(body.action==='parentProfile')data=fixture;
   else if(body.action==='parentHistory'){const rows=[...fixture.summary.sessions,...fixture.summary.bookBRounds].filter(s=>!body.stage||s.stage===body.stage||s.scope?.includes(body.stage));data={sessions:rows,nextOffset:null};}
   else return route.fulfill({status:400,headers,json:{error:'Unexpected test action'}});
   return route.fulfill({status:200,headers,json:data});
  });
  page.setDefaultTimeout(5000);const screen=page.locator('#libraryScreen');
  const row=label=>screen.locator('button.library-row').filter({hasText:label}).first();
  const back=()=>screen.locator('button.back-link').click();
  async function shot(label){await page.screenshot({path:'test-screenshots/'+name+'-'+label+'.png',fullPage:true});const size=await page.evaluate(()=>({scroll:document.documentElement.scrollWidth,width:innerWidth,overflow:[...document.querySelectorAll("body *")].filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,6).map(e=>e.className||e.id||e.tagName)}));assert.ok(size.scroll<=size.width+1,label+' horizontal overflow '+JSON.stringify(size));}
  try{
   await page.goto(url);await page.locator('#email').fill('test@example.invalid');await page.locator('#recover').click();
   await page.getByText(/ontvang je een herstellink/).waitFor();
   await page.locator('#password').fill('synthetic-password');await page.locator('#loginForm button[type=submit]').click();
   await page.locator('#profiles button').first().click();await page.locator('#dashboard').waitFor({state:'visible'});
   await shot('01-overview');
   await page.locator('[data-tab=library]').click();await shot('02-books');
   await row('Deel A').click();await row('Thema 1').click();await row('Organismen').click();assert.match(await screen.innerText(),/Leerdoelen/);await shot('03-A-paragraph');
   await page.locator('#breadcrumbs button').first().click();
   await row('Deel B').click();await shot('04-B-themes');
   await row('Thema 5').click();assert.match(await screen.innerText(),/Voelen, ruiken en proeven/);await back();await row('Thema 6').click();assert.match(await screen.innerText(),/Bloemen/);assert.doesNotMatch(await screen.innerText(),/Gehoorschade|Samenhang/);await back();await row('Thema 4').click();assert.doesNotMatch(await screen.innerText(),/Nog geen lesstof|Snurkende buldogs|Blessures/);await shot('05-B-parts');
   await row('Het skelet').click();assert.match(await screen.innerText(),/50%/);await shot('06-B-paragraph');
   for(const [label,key] of [['Checkvragen','checks'],['Oefenrondes','practice'],['Uitdagingen','challenge'],['Herhaling','review'],['Gemaakte fouten','mistakes'],['Historie','history']]){
    await row(label).click();await shot('07-'+key);
    if(key==='practice'){await row('Oefenen').click();assert.match(await screen.innerText(),/Gegeven antwoord/);await shot('08-answer');await back();}
    await back();
   }
   await page.locator('#breadcrumbs button').first().click();await row('Deel B').click();await row('Thema 4').click();await row('Het skelet').click();await row('Gemaakte fouten').click();assert.ok(!(await screen.innerText()).includes('Test spieren fout'));await back();await back();await row('Spieren').click();await row('Gemaakte fouten').click();assert.match(await screen.innerText(),/Test spieren fout/);await back();await row('Proeftoetsen').click();await row('Proeftoets').click();assert.match(await screen.innerText(),/1 \/ 2 goed/);await shot('10-mixed-test');if(name==='phone'){await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));const bounds=await page.evaluate(()=>{const a=document.querySelector('#libraryScreen .answer-card:last-of-type'),n=document.querySelector('.portal-sidebar .tabs');return {answerBottom:a.getBoundingClientRect().bottom,navTop:n.getBoundingClientRect().top}});assert.ok(bounds.answerBottom<=bounds.navTop,'Last answer obscured '+JSON.stringify(bounds));}
   await page.locator('[data-tab=activities]').click();await page.locator('#activities .session-card').first().waitFor({state:'visible'});await shot('09-history');assert.equal(errors.length,0,errors.join('; '));console.log(name+' PASS');
  }catch(e){failures.push(name+': '+e.stack);await page.screenshot({path:'test-screenshots/'+name+'-failure.png',fullPage:true}).catch(()=>{});}
  finally{await context.close();}
 }
}finally{await browser.close();server.close();}
if(failures.length)throw Error(failures.join('\n'));
