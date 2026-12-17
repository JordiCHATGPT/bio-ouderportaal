const vm=require('node:vm'),assert=require('node:assert/strict');
const script=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','herstel.js'),'utf8');
async function check(mode){
 const nodes={},calls=[];
 function el(id){return nodes[id]??={hidden:true,focus(){},reset(){el('first').value=el('again').value=''}}}
 let clean=false;
 vm.runInNewContext(script,{document:{getElementById:el},window:{addEventListener(){}},location:{hash:mode==='missing'?'':'#herstel='+'a'.repeat(56),pathname:'/herstel.html'},history:{replaceState(){clean=true}},URLSearchParams,AbortController,setTimeout,clearTimeout,fetch:async(url,opts)=>{
 assert.ok(clean);calls.push(url);
 if(url.endsWith('/verify')){assert.equal(JSON.parse(opts.body).type,'recovery');return {status:mode==='expired'?403:200,ok:mode!=='expired',json:async()=>({access_token:'fake',user:{email:'test@example.invalid'}})}}
 assert.equal(opts.headers.Authorization,'Bearer fake');
 if(url.endsWith('/user')){assert.equal(opts.method,'PUT');assert.equal(JSON.parse(opts.body).password,'test-123456789');}
 return {ok:mode!=='weak',status:mode==='weak'?422:200,json:async()=>({})}
 }});
 assert.ok(clean);assert.equal(calls.length,0);
 if(mode==='missing'){assert.match(el('intro').textContent,/ongeldig/);return}
 await el('start').onclick();
 if(mode==='expired'){assert.match(el('intro').textContent,/verlopen/);return}
 const submit=()=>el('password').onsubmit({preventDefault(){}});
 el('first').value='test-123456789';await submit();assert.equal(calls.length,1);
 el('again').value=el('first').value;await submit();
 if(mode==='weak'){assert.match(el('status').textContent,/sterker/);return}
 assert.match(el('intro').textContent,/gewijzigd/);assert.equal(el('first').value,'');assert.equal(calls.length,3);
}
(async()=>{for(const m of ['missing','expired','weak','success']){await check(m);console.log(m,'OK')}})();