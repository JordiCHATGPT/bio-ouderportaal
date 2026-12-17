"use strict";
(()=>{
 const api="https://xypezwwlgcfwedytirwx.supabase.co/auth/v1";
 const pub="sb_publishable_yZ_y1bcTZlpLGmI9flgPIg_mFZsnLUG";
 const el=id=>document.getElementById(id);
 const intro=el("intro"),form=el("password"),start=el("start"),save=el("save"),notice=el("status");
 let hash=new URLSearchParams(location.hash.slice(1)).get("herstel")||"",token="";
 try{history.replaceState(null,"",location.pathname);}catch{hash="";}
 function finish(message){
   hash=token="";form.reset();form.hidden=start.hidden=true;intro.textContent=message;
   notice.textContent="";
 }
 const expired="Deze link is ongeldig of verlopen. Vraag in BIO!logisch een nieuwe link aan via ‘Wachtwoord vergeten?’.";
 if(!/^[a-f0-9]{48,128}$/i.test(hash)){finish(expired);return;}
 start.hidden=false;
 async function call(path,method,payload,bearer){
   const headers={apikey:pub,"Content-Type":"application/json"};
   if(bearer)headers.Authorization="Bearer "+bearer;
   const c=new AbortController(),timer=setTimeout(()=>c.abort(),20000);
   try{
     const r=await fetch(api+path,{method,headers,body:JSON.stringify(payload),credentials:"omit",referrerPolicy:"no-referrer",redirect:"error",cache:"no-store",signal:c.signal});
     return {status:r.status,ok:r.ok,data:await r.json().catch(()=>({}))};
   }finally{clearTimeout(timer);}
 }
 start.onclick=async()=>{
   if(!hash||start.disabled)return;
   start.disabled=true;notice.textContent="Link controleren…";
   try{
     const r=await call("/verify","POST",{token_hash:hash,type:"recovery"});
     if(r.status===429||r.status>=500)throw Error();
     if(!r.ok||!r.data.access_token||!r.data.user?.email)return finish(expired);
     token=r.data.access_token;hash="";start.hidden=true;
     intro.textContent="Kies een nieuw wachtwoord voor "+r.data.user.email+".";
     notice.textContent="";form.hidden=false;el("first").focus();
   }catch{notice.textContent="Controleren is nu niet gelukt. Probeer het later opnieuw.";}
   finally{start.disabled=false;}
 };
 form.onsubmit=async e=>{
   e.preventDefault();
   if(!token||save.disabled)return;
   const value=el("first").value;
   if(value.length<12||value!==el("again").value){notice.textContent="Gebruik minimaal 12 tekens en vul twee keer hetzelfde wachtwoord in.";return;}
   save.disabled=true;notice.textContent="Opslaan…";
   try{
     const r=await call("/user","PUT",{password:value},token);
     if(r.status===401||r.status===403)return finish(expired);
     if(!r.ok){
       notice.textContent=r.status===422||r.status===400?"Kies een ander, sterker wachtwoord dat je nog niet gebruikt hebt.":"Opslaan is nu niet gelukt. Probeer het later opnieuw.";return;
     }
     const session=token;
     finish("Je wachtwoord is gewijzigd. Sluit deze pagina en log in bij BIO!logisch met je nieuwe wachtwoord.");
     call("/logout?scope=local","POST",{},session).catch(()=>{});
   }catch{notice.textContent="Opslaan is niet bevestigd. Controleer je verbinding en probeer opnieuw in te loggen.";}
   finally{save.disabled=false;}
 };
 window.addEventListener("pagehide",()=>finish(expired));
})();