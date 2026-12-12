/* Leo Swarm Rebuild — independent browser implementation */
(function(){
"use strict";
const $ = (s,r=document)=>r.querySelector(s);
const wait = ms=>new Promise(r=>setTimeout(r,ms));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const colors=["#d6b56d","#65b8ff","#b58aff","#66d6a3","#ff8290","#f2a65a","#8bd3dd","#e6a8d7","#a7d889","#f0d77a","#9da8ff","#ff9f9f","#8fe0bd","#c6a0ff","#f5c08b","#9bd1ff"];
const names=["ART DIRECTOR","LAYOUT DESIGNER","UI BUILDER","TYPE DESIGNER","COMPONENT BUILDER","VISUAL DESIGNER","GRID SPECIALIST","MEDIA BUILDER","DETAIL DESIGNER","INTERACTION DESIGNER","ALIGNMENT AGENT","CONTENT BUILDER","MOTION DESIGNER","STRUCTURE AGENT","FINISHING AGENT","QA DESIGNER"];
let activeRun=null;
function run(){
 if(activeRun && activeRun.running) return activeRun.promise;
 const state={running:true,speed:1,sound:false,host:null,shadow:null,agents:[],raf:0,scrolling:false,clones:[],originals:[],layers:[],tasks:[],done:0,total:0,started:false,tour:true};
 activeRun=state;
 state.promise=execute(state).catch(err=>{console.error("Leo Swarm:",err);cleanup(state,true);}).finally(()=>{state.running=false;});
 return state.promise;
}
function copyStyle(from,to){
 const cs=getComputedStyle(from);
 const props=["display","box-sizing","font-family","font-size","font-weight","font-style","line-height","letter-spacing","text-align","text-transform","text-decoration","white-space","color","background-color","background-image","background-size","background-position","background-repeat","border","border-top","border-right","border-bottom","border-left","border-radius","box-shadow","opacity","padding","margin","width","height","min-width","max-width","min-height","max-height","flex","flex-direction","flex-wrap","flex-grow","flex-shrink","align-items","align-content","align-self","justify-content","justify-items","gap","grid-template-columns","grid-template-rows","grid-column","grid-row","object-fit","object-position","overflow","list-style","transform","clip-path"];
 for(const p of props){const v=cs.getPropertyValue(p);if(v)to.style.setProperty(p,v);}
 to.style.setProperty("visibility","hidden","important");
 to.style.setProperty("pointer-events","none","important");
}
function makeHost(st){
 const host=document.createElement("div");host.id="leo-swarm-rebuild-host";
 Object.assign(host.style,{position:"absolute",left:"0",top:"0",width:"100%",height:"1px",zIndex:"2147483000",pointerEvents:"none",visibility:"visible"});
 document.body.appendChild(host);st.host=host;
 const root=host.attachShadow({mode:"open"});st.shadow=root;
 const css=document.createElement("style");
 css.textContent=[
 ":host{all:initial}*{box-sizing:border-box}",
 "#stage{position:absolute;left:0;top:0;width:100%;overflow:hidden;background:#080808;color:#f5f0e5;font-family:Arial,sans-serif;pointer-events:none}",
 ".section-copy{position:absolute;left:0;overflow:hidden;contain:layout style paint}",
 ".section-copy>*{pointer-events:none!important}",
 ".layer{visibility:hidden!important;opacity:0!important;transition:opacity .18s ease,clip-path .5s cubic-bezier(.2,.7,.2,1)!important;clip-path:inset(0 100% 0 0)!important}",
 ".layer.built{visibility:visible!important;opacity:1!important;clip-path:inset(0 0 0 0)!important}",
 "#agents{position:fixed;inset:0;z-index:30;pointer-events:none;overflow:hidden}",
 ".cursor{position:absolute;left:0;top:0;width:19px;height:27px;will-change:transform;filter:drop-shadow(0 2px 4px #000);opacity:0}",
 ".cursor svg{width:19px;height:27px;display:block}",
 ".tag{position:absolute;left:16px;top:15px;padding:4px 6px;border-radius:3px;color:#080808;background:var(--c);font:700 8px/1.2 Arial;letter-spacing:.5px;white-space:nowrap}",
 ".ghost{position:fixed;z-index:35;border:1px solid var(--c);background:rgba(130,130,130,.24);box-shadow:0 0 0 1px #fff1,0 8px 30px #0008;pointer-events:none}",
 ".ghost:after{content:attr(data-size);position:absolute;right:0;top:-19px;padding:3px 5px;background:var(--c);color:#080808;font:700 9px Arial;white-space:nowrap}",
 ".typing{position:fixed;z-index:36;overflow:hidden;white-space:pre-wrap;pointer-events:none;background:rgba(8,8,8,.93);border-left:1px solid var(--c);padding:3px 5px;min-height:1.2em}",
 ".typing:after{content:'';display:inline-block;height:1em;border-left:1px solid var(--c);vertical-align:-2px;animation:blink .7s steps(2) infinite}",
 "@keyframes blink{50%{opacity:0}}",
 "#hud{position:fixed;z-index:60;left:14px;top:14px;width:min(360px,calc(100vw - 28px));padding:11px 13px;border:1px solid #d6b56d77;border-radius:8px;background:rgba(8,8,8,.9);color:#f5f0e5;font:10px/1.5 Arial;letter-spacing:1px;backdrop-filter:blur(14px);pointer-events:auto;box-shadow:0 10px 35px #0008}",
 "#hud strong{display:block;color:#d6b56d;font-size:9px;letter-spacing:2px;margin-bottom:4px}",
 "#status{color:#c8c0b0;min-height:15px;letter-spacing:.4px}",
 ".bar{height:2px;background:#302a20;margin:9px 0 8px;overflow:hidden}.bar i{display:block;height:100%;width:0;background:#d6b56d;box-shadow:0 0 12px #d6b56d;transition:width .2s}",
 ".controls{display:flex;align-items:center;gap:5px;flex-wrap:wrap}",
 "button{border:1px solid #75613d;background:#17140e;color:#e9d6a8;border-radius:4px;padding:5px 8px;font:700 9px Arial;letter-spacing:.6px}button.on{background:#d6b56d;color:#080808}",
 "#done{position:fixed;inset:0;z-index:50;display:grid;place-items:center;background:rgba(8,8,8,.3);opacity:0;pointer-events:none;transition:opacity .5s}#done.show{opacity:1;pointer-events:auto}#done div{padding:22px 26px;text-align:center;background:#0b0a08ed;border:1px solid #d6b56d88;border-radius:8px;box-shadow:0 15px 55px #0009}#done b{display:block;color:#d6b56d;font:700 10px Arial;letter-spacing:3px;margin-bottom:10px}#done span{font:11px Arial;color:#eee}",
 "@media(max-width:600px){#hud{left:8px;top:8px;padding:9px 10px}.tag{font-size:6px;left:12px}.cursor{width:17px;height:24px}.cursor svg{width:17px;height:24px}}"
 ].join("");
 root.appendChild(css);
 const stage=document.createElement("div");stage.id="stage";root.appendChild(stage);st.stage=stage;
 const agents=document.createElement("div");agents.id="agents";root.appendChild(agents);st.agentRoot=agents;
 const hud=document.createElement("div");hud.id="hud";
 hud.innerHTML='<strong>LEO / SWARM REBUILD</strong><div id="status">Capturing the page structure…</div><div class="bar"><i></i></div><div class="controls"><button data-speed="1" class="on">1×</button><button data-speed="2">2×</button><button data-speed="3">3×</button><button data-sound="1">SOUND OFF</button><button data-tour="1">TOUR ON</button><button data-live="1">GO LIVE</button></div>';
 root.appendChild(hud);st.hud=hud;
 const done=document.createElement("div");done.id="done";done.innerHTML='<div><b>REBUILD COMPLETE</b><span>All layers assembled by the swarm.</span><p><button data-replay="1">REPLAY</button> <button data-live="1">GO LIVE</button></p></div>';root.appendChild(done);st.donePanel=done;
 hud.addEventListener("click",e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.dataset.speed){st.speed=Number(b.dataset.speed);hud.querySelectorAll("[data-speed]").forEach(x=>x.classList.toggle("on",x===b));}
 if(b.dataset.sound){st.sound=!st.sound;b.textContent=st.sound?"SOUND ON":"SOUND OFF";b.classList.toggle("on",st.sound);}
 if(b.dataset.tour){st.tour=!st.tour;b.textContent=st.tour?"TOUR ON":"TOUR PAUSED";b.classList.toggle("on",st.tour);}
 if(b.dataset.live)goLive(st);
 });
 done.addEventListener("click",e=>{if(e.target.closest("[data-replay]")){done.classList.remove("show");resetAndRun(st);}else if(e.target.closest("[data-live]"))goLive(st);});
 return stage;
}
function status(st,msg){const n=st.hud&&st.hud.querySelector("#status");if(n)n.textContent=msg;}
function snapshot(st){
 st.previousScrollBehavior=document.documentElement.style.scrollBehavior;
 document.documentElement.style.scrollBehavior="auto";
 const selectors=["header",".hero",".about",".journey",".skills",".experience",".projects",".quote",".contact",".closing-section","footer"];
 const originals=[];
 for(const sel of selectors){const el=$(sel);if(el&&!originals.includes(el))originals.push(el);}
 st.originals=originals;
 const stage=st.stage;
 const pageHeight=Math.max(document.documentElement.scrollHeight,document.body.scrollHeight);
 stage.style.height=pageHeight+"px";
 for(const original of originals){
  const r=original.getBoundingClientRect(), top=r.top+window.scrollY;
  const clone=original.cloneNode(true);
  clone.classList.remove("reveal","visible");
  const wrap=document.createElement("div");wrap.className="section-copy";
  Object.assign(wrap.style,{top:top+"px",left:r.left+"px",width:r.width+"px",height:r.height+"px"});
  // Pair original and clone nodes, preserving the actual computed visual design.
  const a=[original,...original.querySelectorAll("*")],b=[clone,...clone.querySelectorAll("*")];
  for(let i=0;i<Math.min(a.length,b.length);i++){
   copyStyle(a[i],b[i]);
   b[i].removeAttribute("id");
   b[i].removeAttribute("onclick");
   b[i].classList.remove("reveal","visible");
   if(b[i].tagName==="IMG"){b[i].setAttribute("draggable","false");}
  }
  clone.style.setProperty("display",getComputedStyle(original).display);
  clone.style.setProperty("visibility","visible","important");
  clone.style.setProperty("opacity","1","important");
  clone.style.setProperty("width","100%");
  clone.style.setProperty("height","100%");
  wrap.appendChild(clone);stage.appendChild(wrap);
  st.clones.push({original,wrap,clone,top,height:r.height});
  // Build targets from visually meaningful descendants, not every wrapper div.
  const candidates=[original,...original.querySelectorAll("h1,h2,h3,p,a,button,img,li,.card,.skill-item,.timeline-item,.section-heading,.hero-photo-frame,.logo,nav,.gold-line,.skill-icon,.documentation-category,.quote")];
  const seen=new Set();
  for(const target of candidates){
   if(seen.has(target)||target===original)continue;seen.add(target);
   const tr=target.getBoundingClientRect();
   if(tr.width<3||tr.height<3)continue;
   if(target.closest("script,style"))continue;
   const idx=a.indexOf(target);if(idx<0||!b[idx])continue;
   const mirror=b[idx];
   mirror.classList.add("layer");
   mirror.style.setProperty("visibility","hidden","important");
   mirror.style.setProperty("opacity","0","important");
   st.layers.push({original:target,mirror,wrap,kind:target.matches("h1,h2,h3,p,a,button,li")?"text":target.tagName==="IMG"?"media":"rect",label:labelFor(target)});
  }
 }
 // Keep the live document in place but visually blank beneath the isolated rebuild stage.
 document.body.classList.add("leo-swarm-hidden");
 const hide=document.createElement("style");hide.id="leo-swarm-page-hide";
 hide.textContent="body.leo-swarm-hidden>header,body.leo-swarm-hidden>section,body.leo-swarm-hidden>footer,body.leo-swarm-hidden>main,body.leo-swarm-hidden>#backTop{visibility:hidden!important}body.leo-swarm-hidden>div:not(#leo-swarm-rebuild-host){visibility:hidden!important}";
 document.head.appendChild(hide);st.hideStyle=hide;
}
function labelFor(el){const s=(el.innerText||el.alt||el.getAttribute("aria-label")||el.tagName).trim().replace(/\s+/g," ");return s.slice(0,24).toUpperCase();}
function makeAgents(st){
 const root=st.agentRoot;
 for(let i=0;i<16;i++){
  const n=document.createElement("div");n.className="cursor";n.style.setProperty("--c",colors[i%colors.length]);
  n.innerHTML='<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg><span class="tag">'+names[i]+'</span>';
  root.appendChild(n);
  const sx=innerWidth*(.08+(i%4)*.27),sy=innerHeight*(.18+Math.floor(i/4)*.19);
  st.agents.push({el:n,x:sx,y:sy,vx:0,vy:0,gx:sx,gy:sy,phase:Math.random()*6.28,color:colors[i%colors.length],busy:false});
 }
}
function startPhysics(st){
 let last=0;
 const tick=t=>{
  if(!st.running)return;
  const dt=Math.min(.035,(t-last)/1000||.016);last=t;
  const agents=st.agents, cx=innerWidth*.5,cy=innerHeight*.45;
  for(let i=0;i<agents.length;i++){
   const a=agents[i];if(!a.el.isConnected)continue;
   let sx=0,sy=0,ax=0,ay=0,n=0;
   for(let j=0;j<agents.length;j++){if(i===j)continue;const o=agents[j],dx=a.x-o.x,dy=a.y-o.y,d=Math.hypot(dx,dy)||1;
    if(d<65){sx+=dx/d*(65-d);sy+=dy/d*(65-d);}
    if(d<190){ax+=o.vx;ay+=o.vy;n++;}
   }
   if(n){ax/=n;ay/=n;}
   const phase=t*.00055+a.phase, orbit=st.orbiting;
   const gx=orbit?cx+Math.cos(phase+i*.39)*(75+(i%4)*22):a.gx;
   const gy=orbit?cy+Math.sin(phase+i*.39)*(45+(i%5)*14):a.gy;
   const dx=gx-a.x,dy=gy-a.y;
   let fx=dx*2.1+sx*1.35+(ax-a.vx)*.28,fy=dy*2.1+sy*1.35+(ay-a.vy)*.28;
   const mx=st.pointerX??-9999,my=st.pointerY??-9999,md=Math.hypot(a.x-mx,a.y-my);
   if(md<100){fx+=(a.x-mx)/Math.max(1,md)*(100-md)*2.8;fy+=(a.y-my)/Math.max(1,md)*(100-md)*2.8;}
   a.vx=(a.vx+fx*dt*8)*.88;a.vy=(a.vy+fy*dt*8)*.88;
   const max=st.speed*1150,mag=Math.hypot(a.vx,a.vy);if(mag>max){a.vx=a.vx/mag*max;a.vy=a.vy/mag*max;}
   a.x+=a.vx*dt*60;a.y+=a.vy*dt*60;
   a.el.style.opacity="1";a.el.style.transform="translate3d("+a.x+"px,"+a.y+"px,0)";
  }
  st.raf=requestAnimationFrame(tick);
 };
 st.orbiting=false;st.raf=requestAnimationFrame(tick);
 st.shadow.addEventListener("pointermove",e=>{st.pointerX=e.clientX;st.pointerY=e.clientY;});
}
function setGoal(st,agent,x,y){const a=st.agents[agent%st.agents.length];a.gx=x;a.gy=y;}
function cursorMove(st,agent,x,y,duration=300){
 const a=st.agents[agent%st.agents.length];a.gx=x;a.gy=y;
 return wait(duration/st.speed);
}
function ghost(st,x,y,w,h,color){
 const g=document.createElement("div");g.className="ghost";g.style.setProperty("--c",color);
 Object.assign(g.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});
 g.dataset.size=Math.round(w)+" × "+Math.round(h);st.agentRoot.appendChild(g);return g;
}
async function buildLayer(st,layer,index){
 const el=layer.original,mirror=layer.mirror,wrap=layer.wrap;
 const r=el.getBoundingClientRect();if(r.width<3||r.height<3)return;
 const agent=index%st.agents.length, color=st.agents[agent].color;
 const x=clamp(r.left,8,innerWidth-8),y=clamp(r.top,70,innerHeight-8);
 await cursorMove(st,agent,x,y,110+Math.random()*140);
 const box=ghost(st,x,y,1,1,color);
 const width=clamp(r.width,3,innerWidth-x),height=clamp(r.height,3,innerHeight-y);
 box.style.transition="width "+(260/st.speed)+"ms ease,height "+(260/st.speed)+"ms ease";
 await new Promise(resolve=>requestAnimationFrame(()=>{box.style.width=width+"px";box.style.height=height+"px";box.dataset.size=Math.round(r.width)+" × "+Math.round(r.height);setTimeout(resolve,280/st.speed);}));
 await cursorMove(st,agent,clamp(r.right,10,innerWidth-10),clamp(r.bottom,80,innerHeight-8),100);
 box.remove();
 // Text is progressively typed on a transient editor-like layer before the exact clone appears.
 if(layer.kind==="text"){
  const txt=(el.innerText||el.textContent||"").trim();
  if(txt&&txt.length<130){
   const cs=getComputedStyle(el),type=document.createElement("div");type.className="typing";
   Object.assign(type.style,{left:x+"px",top:y+"px",width:Math.max(40,Math.min(r.width,innerWidth-x))+"px",color:cs.color,fontFamily:cs.fontFamily,fontSize:cs.fontSize,fontWeight:cs.fontWeight,lineHeight:cs.lineHeight});
   st.agentRoot.appendChild(type);
   const step=Math.max(1,Math.ceil(txt.length/24));
   for(let k=step;k<=txt.length;k+=step){type.textContent=txt.slice(0,k);await wait(18/st.speed);}
   type.textContent=txt;await wait(70/st.speed);type.remove();
  }
 }
 mirror.classList.add("built");
 mirror.querySelectorAll("*").forEach(child=>{if(!child.classList.contains("layer"))child.style.setProperty("visibility","visible","important");});
 st.done++;const bar=st.hud.querySelector(".bar i");if(bar)bar.style.width=(st.done/st.total*100)+"%";
 status(st,"Building "+layer.label+" · "+st.done+" / "+st.total);
 if(st.sound)beep(st);
}
function beep(st){try{const C=window.AudioContext||window.webkitAudioContext;if(!st.audio)st.audio=new C();const o=st.audio.createOscillator(),g=st.audio.createGain();o.type="sine";o.frequency.value=520+Math.random()*420;g.gain.setValueAtTime(.025,st.audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,st.audio.currentTime+.07);o.connect(g);g.connect(st.audio.destination);o.start();o.stop(st.audio.currentTime+.075);}catch(e){}}
async function scrollToSection(st,section){
 if(!st.tour)return;
 st.scrolling=true;const target=section.getBoundingClientRect().top+window.scrollY;
 const start=window.scrollY,distance=target-start,duration=clamp(Math.abs(distance)*.7,550,1500)/st.speed,startTime=performance.now();
 await new Promise(resolve=>{const step=now=>{const p=clamp((now-startTime)/duration,0,1),e=1-Math.pow(1-p,3);window.scrollTo(0,start+distance*e);
  st.agents.forEach((a,i)=>{a.gx=innerWidth*(.12+(i%8)*.105);a.gy=innerHeight*(.35+(Math.floor(i/8))*.24)+Math.sin(now*.004+i)*20;});
  if(p<1)requestAnimationFrame(step);else resolve();};requestAnimationFrame(step);});
 st.scrolling=false;
}
async function buildAll(st){
 st.orbiting=false;await wait(180/st.speed);
 const groups=st.clones;
 for(const group of groups){
  const tasks=st.layers.filter(x=>x.wrap===group.wrap);
  if(!tasks.length)continue;
  await scrollToSection(st,group.original);
  status(st,"Swarm assembling "+labelFor(group.original)+"…");
  let cursor=0;
  const workers=Array.from({length:Math.min(7,tasks.length)},(_,worker)=>async()=>{
   while(cursor<tasks.length&&st.running){const index=cursor++;await buildLayer(st,tasks[index],worker*2+index);}
  });
  await Promise.all(workers.map(fn=>fn()));
 }
 st.orbiting=true;
 await wait(1100/st.speed);
 st.donePanel.classList.add("show");status(st,"Rebuild complete · portfolio restored as a visual composition.");
}
function restoreOriginal(st){
 document.body.classList.remove("leo-swarm-hidden");
 if(st.previousScrollBehavior!==undefined)document.documentElement.style.scrollBehavior=st.previousScrollBehavior;
 if(st.hideStyle)st.hideStyle.remove();
 if(st.host)st.host.remove();
 st.running=false;if(st.raf)cancelAnimationFrame(st.raf);
 if(st.audio)st.audio.close().catch(()=>{});
}
function goLive(st){restoreOriginal(st);window.scrollTo({top:0,behavior:"smooth"});}
function cleanup(st,restore){if(restore)restoreOriginal(st);}
async function resetAndRun(st){
 // Re-enter the build with a fresh snapshot and a fresh cursor swarm.
 restoreOriginal(st);await wait(250);run();
}
async function execute(st){
 makeHost(st);status(st,"Snapshotting page geometry, text and media…");
 snapshot(st);makeAgents(st);startPhysics(st);
 st.total=st.layers.length;
 if(!st.total){status(st,"No build layers found.");return;}
 status(st,"16 agents connected · "+st.total+" visual layers queued.");
 await wait(900);
 await buildAll(st);
}
window.LeoSwarmRebuild={run};
})();