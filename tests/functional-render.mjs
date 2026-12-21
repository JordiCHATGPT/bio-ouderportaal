import {readFileSync} from "node:fs";
async function run(source,fixture){
 class N{reset(){} constructor(tag){this.tagName=tag;this.children=[];this._text="";this.style={};this.dataset={};this.events={};this.hidden=false;this.value="";this.className="";this.classList={add:()=>{},toggle:()=>{}}}get textContent(){return this._text+this.children.map(n=>n.textContent).join(" ")}set textContent(v){this._text=String(v);this.children=[]}get firstChild(){return this.children[0]}get options(){return this.children}append(...ns){this.children.push(...ns)}prepend(...ns){this.children.unshift(...ns)}replaceChildren(...ns){this.children=ns;this._text=""}setAttribute(k,v){this[k]=v}addEventListener(k,f){this.events[k]=f}querySelector(s){return walk(this).find(n=>n.className.split(" ").includes(s.slice(1)))||null}click(){return this.events.click?.({target:this})}}
 const walk=n=>[n,...n.children.flatMap(walk)];const nodes=new Map();const document={createElement:t=>new N(t),getElementById:id=>{if(!nodes.has(id))nodes.set(id,new N("div"));return nodes.get(id)},querySelectorAll:()=>[]};const window={addEventListener(){},scrollTo:()=>{}};const location={hash:""};let requests=0;const fetch=async()=>{requests++;throw Error("Network forbidden in test")};
 const checks=[];const check=(name,fn)=>{try{if(!fn())throw Error("assertion failed");checks.push({name,pass:true})}catch(e){checks.push({name,pass:false,error:String(e)})}};
 const api=new Function("document","window","location","fetch",source+"\nreturn {setup:(f)=>{currentProfile=f.profile;demoMode=true;renderDashboard(f,f.profile)},openRoute,route:()=>route,bookBParts,bRounds,bKnowledge,bPercent,localSessions,renderOverviewDetails,loadHistory,summaryData,partInfo};")(document,window,location,fetch);const $=document.getElementById;const screen=()=>$("libraryScreen");const click=(label)=>{const n=walk(screen()).find(n=>n.tagName==="button"&&n.textContent.includes(label));if(!n)throw Error("Missing "+label);n.click();};const theme="Thema 4 · Stevigheid en beweging";api.setup(fixture);api.openRoute({level:"books"});
 check("A/B book selection",()=>screen().textContent.includes("Deel A")&&screen().textContent.includes("Deel B"));
 check("B catalog 18 parts / 18 available",()=>api.bookBParts().length===18&&api.bookBParts().filter(x=>x.stage!==null).length===18);
 check("B themes via click",()=>{click("Deel B");return api.route().book==="B"&&screen().textContent.includes("Thema 5")&&screen().textContent.includes("Thema 6")});
 check("B theme 4 shows regular material",()=>{click(theme);return screen().textContent.includes("Het skelet")&&!screen().textContent.includes("Nog geen lesstof")});
 check("B paragraph navigation",()=>{click("Het skelet");return api.route().stage===401&&screen().textContent.includes("Checkvragen")&&screen().textContent.includes("50%")});
 check("B knowledge completed and passed",()=>api.bKnowledge(401).passed&&api.bKnowledge(401).completed&&!api.bKnowledge(402).completed);
 check("B latest practice score",()=>api.bPercent(401)===50&&api.bPercent(402)===null);
 for(const [label,mode,count] of [["Checkvragen","knowledge",2],["Oefenrondes","practice",1],["Uitdagingen","challenge",1],["Herhaling","review-test",1],["Historie","all",5]]){check("B section "+label,()=>{api.openRoute({level:"part",book:"B",theme,stage:401});click(label);return api.route().section===mode&&walk(screen()).filter(n=>n.className==="library-row").length===count});}
 check("B drill-down to question answers",()=>{api.openRoute({level:"section",book:"B",theme,stage:401,section:"practice"});click("Oefenen");return api.route().level==="round"&&screen().textContent.includes("Gegeven antwoord")&&screen().textContent.includes("Fout beantwoord")});
 check("B mistakes view",()=>{api.openRoute({level:"section",book:"B",theme,stage:401,section:"mistakes"});return screen().textContent.includes("Fout beantwoord")});
 check("B all rounds count",()=>api.localSessions(401,"all").length===5);
 check("A still navigable",()=>{api.openRoute({level:"books"});click("Deel A");click("Thema 1");click("Organismen");return api.route().book==="A"&&api.route().stage===1&&screen().textContent.includes("Leerdoelen")});
 check("A/B local history separation",()=>api.localSessions(1,"all").length===1&&api.localSessions(401,"all").length===5&&api.localSessions(0,"all").length===6);
 check("B overview attention",()=>$("attentionOverview").textContent.includes("Het skelet")&&$("attentionOverview").textContent.includes("50%"));
 check("No real network calls",()=>requests===0);const mixed={"book":"B","roundId":"mixed-v136","when":"2026-12-09T20:00:00Z","stage":401,"scope":[401,404],"mode":"test","activity":"Proeftoets","score":1,"total":2,"items":[{"id":"B-t4-p1-v1","stage":401,"question":"Test skelet goed","answer":"goed","correct":"goed","good":true},{"id":"B-t4-p4-v1","stage":404,"question":"Test spieren fout","answer":"fout","correct":"goed","good":false}]};const mf=JSON.parse(JSON.stringify(fixture));mf.summary.bookBRounds.unshift(mixed);api.setup(mf);
check("Mixed test occurs once in overall history",()=>api.localSessions(0,"test").length===1&&api.localSessions(0,"test")[0].score===1);
check("Mixed test linked to both sections",()=>api.localSessions(401,"test").length===1&&api.localSessions(404,"test").length===1);
check("Wrong answer not shown under skeleton",()=>{api.openRoute({level:"section",book:"B",theme,stage:401,section:"mistakes"});return !screen().textContent.includes("Test spieren fout")});
check("Wrong answer shown under muscles",()=>{api.openRoute({level:"section",book:"B",theme,stage:404,section:"mistakes"});return screen().textContent.includes("Test spieren fout")});
check("B test section present",()=>{api.openRoute({level:"part",book:"B",theme,stage:404});return screen().textContent.includes("Proeftoetsen")});
check("A+B weighted score excludes B checks",()=>$("avg").textContent==="67%");
check("B-only progress is recognized",()=>{const bf=JSON.parse(JSON.stringify(mf));Object.assign(bf.summary,{completedGoals:0,sessionCount:0,studyMilliseconds:0,overallTotal:0,overallGood:0,sessions:[],mistakes:[]});api.setup(bf);return $("avg").textContent==="60%"&&$("tests").textContent==="3"});
return checks;
}
const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
const fixture=JSON.parse(readFileSync(new URL("./fixture-167.json",import.meta.url),"utf8"));
const result=await run(html.match(/<script[^>]*>([\s\S]*?)<\/script>/)[1],fixture);
console.log(JSON.stringify(result,null,2));if(result.some(x=>!x.pass))process.exitCode=1;
