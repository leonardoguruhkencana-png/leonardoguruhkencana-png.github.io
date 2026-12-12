/* Leo Swarm Rebuild — DOM-faithful independent reconstruction engine */
(function () {
  "use strict";
  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const palette = ["#d6b56d","#65b8ff","#b58aff","#66d6a3","#ff8290","#f2a65a","#8bd3dd","#e6a8d7","#a7d889","#f0d77a","#9da8ff","#ff9f9f","#8fe0bd","#c6a0ff","#f5c08b","#9bd1ff"];
  const roles = ["ART DIRECTOR","LAYOUT DESIGNER","UI BUILDER","TYPE DESIGNER","COMPONENT BUILDER","VISUAL DESIGNER","GRID SPECIALIST","MEDIA BUILDER","DETAIL DESIGNER","INTERACTION DESIGNER","ALIGNMENT AGENT","CONTENT BUILDER","MOTION DESIGNER","STRUCTURE AGENT","FINISHING AGENT","QA DESIGNER"];
  let current = null;

  function run() {
    if (current && current.running) return current.promise;
    const st = current = { running:true, speed:1, tour:true, sound:false, agents:[], roots:[], tasks:[], done:0, raf:0, scrollLock:false };
    st.promise = execute(st).catch(err => {
      console.error("Leo Swarm Rebuild:", err);
      restore(st);
    }).finally(() => { st.running = false; });
    return st.promise;
  }

  function addStyles() {
    if (document.getElementById("leo-swarm-styles")) return;
    const style = document.createElement("style");
    style.id = "leo-swarm-styles";
    style.textContent = [
      "#leo-swarm-stage{position:absolute;left:0;top:0;width:100%;z-index:2147482000;pointer-events:none;overflow:visible;color:#f5f0e5}",
      "#leo-swarm-stage .swarm-copy{position:absolute;left:0;top:0;width:100%;pointer-events:none!important}",
      "#leo-swarm-stage .swarm-copy *{pointer-events:none!important}",
      "#leo-swarm-stage .swarm-pending{visibility:hidden!important;opacity:0!important}",
      "#leo-swarm-stage .swarm-built{visibility:visible!important;opacity:1!important;transition:opacity .16s ease!important}",
      "body.leo-swarm-running [data-leo-swarm-original='1']{visibility:hidden!important}",
      "#leo-swarm-agents{position:fixed;inset:0;z-index:2147482500;pointer-events:none;overflow:hidden}",
      ".leo-swarm-cursor{position:absolute;left:0;top:0;width:19px;height:27px;will-change:transform;filter:drop-shadow(0 2px 4px #000);opacity:0;transition:opacity .2s}",
      ".leo-swarm-cursor svg{width:19px;height:27px;display:block}",
      ".leo-swarm-tag{position:absolute;left:16px;top:15px;padding:4px 6px;border-radius:3px;color:#080808;background:var(--cursor-color);font:700 8px/1.2 Arial;letter-spacing:.5px;white-space:nowrap}",
      ".leo-swarm-ghost{position:fixed;z-index:2147482600;border:1px solid var(--cursor-color);background:rgba(130,130,130,.22);box-shadow:0 0 0 1px #fff1,0 8px 30px #0008;pointer-events:none}",
      ".leo-swarm-ghost:after{content:attr(data-size);position:absolute;right:0;top:-19px;padding:3px 5px;background:var(--cursor-color);color:#080808;font:700 9px Arial;white-space:nowrap}",
      ".leo-swarm-typing{position:fixed;z-index:2147482601;white-space:pre-wrap;pointer-events:none;border-left:1px solid var(--cursor-color);padding:2px 4px;background:rgba(8,8,8,.94)}",
      ".leo-swarm-typing:after{content:'';display:inline-block;height:1em;border-left:1px solid var(--cursor-color);animation:leo-swarm-blink .7s steps(2) infinite;vertical-align:-2px}@keyframes leo-swarm-blink{50%{opacity:0}}",
      "#leo-swarm-hud{position:fixed;z-index:2147482700;left:14px;top:14px;width:min(360px,calc(100vw - 28px));padding:11px 13px;border:1px solid #d6b56d77;border-radius:8px;background:rgba(8,8,8,.92);color:#f5f0e5;font:10px/1.5 Arial;letter-spacing:1px;backdrop-filter:blur(14px);pointer-events:auto;box-shadow:0 10px 35px #0008}",
      "#leo-swarm-hud strong{display:block;color:#d6b56d;font-size:9px;letter-spacing:2px;margin-bottom:4px}",
      "#leo-swarm-status{color:#c8c0b0;min-height:15px;letter-spacing:.3px}",
      "#leo-swarm-hud .swarm-bar{height:2px;background:#302a20;margin:9px 0 8px;overflow:hidden}#leo-swarm-hud .swarm-bar i{display:block;height:100%;width:0;background:#d6b56d;transition:width .18s}",
      "#leo-swarm-hud .swarm-controls{display:flex;gap:5px;flex-wrap:wrap}#leo-swarm-hud button,#leo-swarm-done button{border:1px solid #75613d;background:#17140e;color:#e9d6a8;border-radius:4px;padding:5px 8px;font:700 9px Arial;letter-spacing:.5px}#leo-swarm-hud button.on{background:#d6b56d;color:#080808}",
      "#leo-swarm-done{position:fixed;inset:0;z-index:2147482650;display:grid;place-items:center;background:rgba(8,8,8,.28);opacity:0;pointer-events:none;transition:opacity .4s}#leo-swarm-done.show{opacity:1;pointer-events:auto}#leo-swarm-done>div{padding:22px 26px;text-align:center;background:#0b0a08ed;border:1px solid #d6b56d88;border-radius:8px;box-shadow:0 15px 55px #0009}#leo-swarm-done b{display:block;color:#d6b56d;font:700 10px Arial;letter-spacing:3px;margin-bottom:10px}#leo-swarm-done span{font:11px Arial;color:#eee}",
      "@media(max-width:600px){#leo-swarm-hud{left:8px;top:8px;padding:9px 10px}.leo-swarm-tag{font-size:6px;left:12px}.leo-swarm-cursor,.leo-swarm-cursor svg{width:17px;height:24px}}"
    ].join("");
    document.head.appendChild(style);
  }

  function makeUI(st) {
    addStyles();
    const stage = document.createElement("div"); stage.id = "leo-swarm-stage";
    stage.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + "px";
    document.body.appendChild(stage); st.stage = stage;
    const agents = document.createElement("div"); agents.id = "leo-swarm-agents"; document.body.appendChild(agents); st.agentRoot = agents;
    const hud = document.createElement("div"); hud.id = "leo-swarm-hud";
    hud.innerHTML = '<strong>LEO / SWARM REBUILD</strong><div id="leo-swarm-status">Menganalisis struktur halaman…</div><div class="swarm-bar"><i></i></div><div class="swarm-controls"><button data-speed="1" class="on">1×</button><button data-speed="2">2×</button><button data-speed="3">3×</button><button data-sound="1">SOUND OFF</button><button data-tour="1">AUTO SCROLL ON</button><button data-live="1">GO LIVE</button></div>';
    document.body.appendChild(hud); st.hud = hud;
    const done = document.createElement("div"); done.id = "leo-swarm-done";
    done.innerHTML = '<div><b>REBUILD COMPLETE</b><span>Semua elemen telah dirakit oleh swarm.</span><p><button data-replay="1">REPLAY</button> <button data-live="1">GO LIVE</button></p></div>';
    document.body.appendChild(done); st.donePanel = done;
    hud.addEventListener("click", e => {
      const b=e.target.closest("button"); if(!b)return;
      if(b.dataset.speed){st.speed=Number(b.dataset.speed);hud.querySelectorAll("[data-speed]").forEach(x=>x.classList.toggle("on",x===b));}
      if(b.dataset.sound){st.sound=!st.sound;b.textContent=st.sound?"SOUND ON":"SOUND OFF";b.classList.toggle("on",st.sound);}
      if(b.dataset.tour){st.tour=!st.tour;b.textContent=st.tour?"AUTO SCROLL ON":"AUTO SCROLL PAUSED";b.classList.toggle("on",st.tour);}
      if(b.dataset.live)goLive(st);
    });
    done.addEventListener("click",e=>{if(e.target.closest("[data-replay]")){restore(st);setTimeout(run,250);}else if(e.target.closest("[data-live]"))goLive(st);});
  }

  function setStatus(st, message) { const n=st.hud&&st.hud.querySelector("#leo-swarm-status"); if(n)n.textContent=message; }
  function getRoots() {
    return Array.from(document.body.children).filter(el => {
      if (["HEADER","SECTION","FOOTER","MAIN"].includes(el.tagName)) return true;
      return false;
    });
  }
  function snapshot(st) {
    st.scrollBehavior=document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior="auto";
    const roots=getRoots();
    roots.forEach((original, rootIndex) => {
      original.setAttribute("data-leo-swarm-original","1");
      const rect=original.getBoundingClientRect();
      const clone=original.cloneNode(true);
      clone.removeAttribute("data-leo-swarm-original");
      clone.classList.remove("reveal","visible");
      clone.querySelectorAll(".reveal,.visible").forEach(n=>n.classList.remove("reveal","visible"));
      clone.querySelectorAll("[onclick]").forEach(n=>n.removeAttribute("onclick"));
      clone.querySelectorAll("script,style").forEach(n=>n.remove());
      clone.querySelectorAll("img").forEach(n=>n.setAttribute("draggable","false"));
      const wrap=document.createElement("div"); wrap.className="swarm-copy";
      Object.assign(wrap.style,{top:(rect.top+window.scrollY)+"px",left:rect.left+"px",width:rect.width+"px"});
      clone.style.setProperty("width","100%");
      clone.style.setProperty("visibility","visible","important");
      wrap.appendChild(clone);st.stage.appendChild(wrap);
      const originalNodes=[original,...original.querySelectorAll("*")];
      const cloneNodes=[clone,...clone.querySelectorAll("*")];
      const selector="h1,h2,h3,h4,p,a,button,img,li,.card,.skill-item,.timeline-item,.section-heading,.hero-photo-frame,.logo,nav,.gold-line,.skill-icon,.documentation-category,.quote,.contact-buttons,.about-photo";
      const candidates=Array.from(original.querySelectorAll(selector));
      const used=new Set();
      candidates.forEach(target=>{
        const index=originalNodes.indexOf(target), mirror=cloneNodes[index];
        if(!mirror||used.has(mirror))return;
        used.add(mirror);
        const r=target.getBoundingClientRect(); if(r.width<3||r.height<3)return;
        mirror.classList.add("swarm-pending");
        st.tasks.push({mirror,wrap,kind:target.matches("img")?"media":target.matches("h1,h2,h3,h4,p")?"text":"component",label:((target.innerText||target.alt||target.tagName).trim().replace(/\s+/g," ").slice(0,28)||"COMPONENT").toUpperCase(),rootIndex});
      });
      st.roots.push({original,wrap,top:rect.top+window.scrollY});
    });
    document.body.classList.add("leo-swarm-running");
  }

  function makeAgents(st) {
    for(let i=0;i<16;i++){
      const el=document.createElement("div");el.className="leo-swarm-cursor";el.style.setProperty("--cursor-color",palette[i]);
      el.innerHTML='<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg><span class="leo-swarm-tag">'+roles[i]+'</span>';
      st.agentRoot.appendChild(el);
      const x=innerWidth*(.06+(i%4)*.29),y=innerHeight*(.13+Math.floor(i/4)*.2);
      st.agents.push({el,x,y,color:palette[i]});
    }
    st.agentRoot.addEventListener("pointermove",e=>{st.pointer={x:e.clientX,y:e.clientY};});
  }

  async function moveCursor(st,index,x,y) {
    const a=st.agents[index%st.agents.length]; const startX=a.x,startY=a.y;
    const distance=Math.hypot(x-startX,y-startY);
    const duration=clamp(distance/(st.speed*1.35),110,620);
    a.el.style.opacity="1";
    const begin=performance.now();
    await new Promise(resolve=>{
      const frame=now=>{
        if(!st.running){resolve();return;}
        const p=clamp((now-begin)/duration,0,1),ease=1-Math.pow(1-p,3);
        a.x=startX+(x-startX)*ease;a.y=startY+(y-startY)*ease;
        a.el.style.transform="translate3d("+a.x+"px,"+a.y+"px,0)";
        if(p<1)requestAnimationFrame(frame);else resolve();
      };requestAnimationFrame(frame);
    });
  }

  async function scrollFor(st, rect) {
    if(!st.tour)return;
    const margin=Math.min(110,innerHeight*.18);
    let target=window.scrollY;
    if(rect.top<margin)target=Math.max(0,window.scrollY+rect.top-margin);
    else if(rect.bottom>innerHeight-margin)target=window.scrollY+rect.bottom-innerHeight+margin;
    if(Math.abs(target-window.scrollY)<30)return;
    st.scrollLock=true;
    const from=window.scrollY,delta=target-from,duration=clamp(Math.abs(delta)*.42,260,760)/st.speed,start=performance.now();
    await new Promise(resolve=>{
      const frame=now=>{
        if(!st.running){resolve();return;}
        const p=clamp((now-start)/duration,0,1),ease=1-Math.pow(1-p,3);
        window.scrollTo(0,from+delta*ease);
        st.agents.forEach((a,i)=>{
          if(i%4!==0){const x=innerWidth*(.08+(i%4)*.28),y=innerHeight*(.25+Math.floor(i/4)*.17);a.el.style.opacity=".8";a.el.style.transform="translate3d("+x+"px,"+y+"px,0)";}
        });
        if(p<1)requestAnimationFrame(frame);else resolve();
      };requestAnimationFrame(frame);
    });
    st.scrollLock=false;
  }

  function makeGhost(st,x,y,w,h,color) {
    const g=document.createElement("div");g.className="leo-swarm-ghost";g.style.setProperty("--cursor-color",color);
    Object.assign(g.style,{left:x+"px",top:y+"px",width:w+"px",height:h+"px"});g.dataset.size=Math.round(w)+" × "+Math.round(h);
    st.agentRoot.appendChild(g);return g;
  }

  async function buildTask(st,task,index) {
    if(!st.running)return;
    let rect=task.mirror.getBoundingClientRect();
    if(rect.width<2||rect.height<2){task.mirror.classList.remove("swarm-pending");return;}
    await scrollFor(st,rect);
    rect=task.mirror.getBoundingClientRect();
    const x=clamp(rect.left,4,innerWidth-8),y=clamp(rect.top,Math.max(60,Math.min(100,innerHeight*.16)),innerHeight-8);
    const w=clamp(rect.width,3,Math.max(3,innerWidth-x)),h=clamp(rect.height,3,Math.max(3,innerHeight-y));
    const agent=index%st.agents.length,a=st.agents[agent];
    // Four nearby agents converge to the same work area while the assigned cursor builds.
    const helpers=[(agent+1)%16,(agent+5)%16,(agent+9)%16];
    await Promise.all([moveCursor(st,agent,x,y),...helpers.map((id,k)=>moveCursor(st,id,clamp(x+(k-1)*34,5,innerWidth-25),clamp(y+34+k*9,55,innerHeight-20)))]);
    const box=makeGhost(st,x,y,1,1,a.color);
    box.style.transition="width "+(240/st.speed)+"ms ease,height "+(240/st.speed)+"ms ease";
    await new Promise(resolve=>requestAnimationFrame(()=>{box.style.width=w+"px";box.style.height=h+"px";box.dataset.size=Math.round(rect.width)+" × "+Math.round(rect.height);setTimeout(resolve,260/st.speed);}));
    await moveCursor(st,agent,clamp(x+w,8,innerWidth-8),clamp(y+h,65,innerHeight-8));
    box.remove();
    if(task.kind==="text"){
      const text=(task.mirror.innerText||task.mirror.textContent||"").trim();
      if(text&&text.length<=110){
        const cs=getComputedStyle(task.mirror),typing=document.createElement("div");typing.className="leo-swarm-typing";typing.style.setProperty("--cursor-color",a.color);
        Object.assign(typing.style,{left:x+"px",top:y+"px",width:Math.max(40,Math.min(rect.width,innerWidth-x))+"px",color:cs.color,font:cs.font, lineHeight:cs.lineHeight});
        st.agentRoot.appendChild(typing);
        const step=Math.max(1,Math.ceil(text.length/22));
        for(let n=step;n<=text.length;n+=step){if(!st.running)break;typing.textContent=text.slice(0,n);await wait(15/st.speed);}
        typing.textContent=text;await wait(55/st.speed);typing.remove();
      }
    }
    task.mirror.classList.remove("swarm-pending");task.mirror.classList.add("swarm-built");
    st.done++;
    const bar=st.hud.querySelector(".swarm-bar i");if(bar)bar.style.width=(st.done/st.total*100)+"%";
    setStatus(st,"Merakit "+task.label+" · "+st.done+" / "+st.total);
    if(st.sound)beep(st);
  }

  function beep(st){try{const C=window.AudioContext||window.webkitAudioContext;if(!st.audio)st.audio=new C();const o=st.audio.createOscillator(),g=st.audio.createGain();o.type="sine";o.frequency.value=520+Math.random()*380;g.gain.setValueAtTime(.018,st.audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,st.audio.currentTime+.06);o.connect(g);g.connect(st.audio.destination);o.start();o.stop(st.audio.currentTime+.065);}catch(e){}}

  async function execute(st) {
    makeUI(st);setStatus(st,"Membuat salinan visual dari DOM asli…");snapshot(st);makeAgents(st);
    st.total=st.tasks.length;
    if(!st.total){setStatus(st,"Tidak ada elemen yang dapat dirakit.");return;}
    setStatus(st,"16 cursor aktif · "+st.total+" elemen masuk antrean.");
    await wait(450);
    // Keep the task order tied to document flow so auto-scroll and construction stay synchronized.
    for(let i=0;i<st.tasks.length&&st.running;i++) await buildTask(st,st.tasks[i],i);
    if(!st.running)return;
    st.agents.forEach((a,i)=>{const x=innerWidth*(.08+(i%8)*.12),y=innerHeight*.82;a.el.style.opacity=".8";a.el.style.transform="translate3d("+x+"px,"+y+"px,0)";});
    await wait(350);
    st.donePanel.classList.add("show");setStatus(st,"Rebuild selesai · semua elemen telah ditampilkan.");
  }

  function restore(st) {
    document.body.classList.remove("leo-swarm-running");
    document.querySelectorAll("[data-leo-swarm-original='1']").forEach(el=>el.removeAttribute("data-leo-swarm-original"));
    if(st.stage)st.stage.remove();if(st.agentRoot)st.agentRoot.remove();if(st.hud)st.hud.remove();if(st.donePanel)st.donePanel.remove();
    if(st.scrollBehavior!==undefined)document.documentElement.style.scrollBehavior=st.scrollBehavior;
    if(st.raf)cancelAnimationFrame(st.raf);if(st.audio)st.audio.close().catch(()=>{});
    st.running=false;
  }
  function goLive(st){restore(st);window.scrollTo({top:0,behavior:"smooth"});}
  window.LeoSwarmRebuild={run};
})();