/* Leo Swarm Rebuild — portfolio-specific modular reconstruction */
(function () {
  "use strict";

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const colors = ["#d6b56d","#65b8ff","#b58aff","#66d6a3","#ff8290","#f2a65a","#8bd3dd","#e6a8d7","#a7d889","#f0d77a","#9da8ff","#ff9f9f"];
  let active = null;

  function run() {
    if (active && active.running) return active.promise;
    const st = active = {
      running:true, speed:1, auto:true, sound:false, agents:[], tasks:[], nextTaskAgent:0, replicaPanels:new Map(),
      done:0, total:0, mobile:window.matchMedia("(max-width: 700px)").matches, agentCount:window.matchMedia("(max-width: 700px)").matches ? 2 : 4, maxAgentCount:window.matchMedia("(max-width: 700px)").matches ? 12 : 24, stage:null, agentLayer:null, hud:null, finish:null
    };
    st.promise = execute(st).catch(err => {
      console.error("Leo Swarm:", err);
      restore(st);
    }).finally(() => { st.running = false; });
    return st.promise;
  }

  function styles() {
    if (document.getElementById("leo-swarm-styles")) return;
    const style = document.createElement("style");
    style.id = "leo-swarm-styles";
    style.textContent = [
      "#leo-swarm-stage{position:absolute;left:0;top:0;width:100%;z-index:2147482000;pointer-events:none;overflow:visible;color:#f5f0e5}",
      "#leo-swarm-stage .swarm-root{position:absolute;left:0;width:100%;pointer-events:none}",
      "#leo-swarm-stage .swarm-root>*{pointer-events:none!important}",
      "#leo-swarm-stage [data-swarm-item]{visibility:hidden!important;opacity:0!important}",
      "#leo-swarm-stage [data-swarm-item].swarm-built{visibility:visible!important;opacity:1!important;transition:opacity .2s ease!important}",
      "body.leo-swarm-running>[data-swarm-root]{visibility:hidden!important}",
      "#leo-swarm-agents{position:fixed;inset:0;z-index:2147482500;pointer-events:none;overflow:hidden}",
      ".leo-swarm-cursor{position:absolute;left:0;top:0;width:20px;height:28px;will-change:transform;filter:none;opacity:0}",
      ".leo-swarm-cursor svg{width:20px;height:28px;display:block}",
      ".leo-swarm-ghost{position:fixed;z-index:2147482600;border:1px solid var(--cursor-color);background:rgba(130,130,130,.10);box-shadow:none;filter:none;pointer-events:none}",
      ".leo-swarm-copy-in-motion,.leo-swarm-copy-in-motion *,.leo-swarm-copy-in-motion:before,.leo-swarm-copy-in-motion:after,.leo-swarm-copy-in-motion *:before,.leo-swarm-copy-in-motion *:after{filter:none!important;backdrop-filter:none!important;box-shadow:none!important;text-shadow:none!important;opacity:1!important;animation:none!important}",
      ".leo-swarm-image-copy{position:fixed;z-index:2147482610;display:block;object-fit:cover;pointer-events:none;border:1px solid #d6b56d;box-shadow:none;filter:none;border-radius:0;background:transparent;will-change:left,top,width,height}",
      ".leo-swarm-ghost:after{content:attr(data-size);position:absolute;right:0;top:-19px;padding:3px 5px;background:var(--cursor-color);color:#080808;font:700 9px Arial;white-space:nowrap}",
      ".leo-swarm-typing{position:fixed;z-index:2147482601;white-space:pre-wrap;overflow:hidden;pointer-events:none;padding:1px 3px;background:rgba(8,8,8,.94);border-left:1px solid var(--cursor-color)}",
      ".leo-swarm-typing:after{content:'';display:inline-block;height:1em;border-left:1px solid var(--cursor-color);animation:leo-swarm-blink .7s steps(2) infinite;vertical-align:-2px}",
      "@keyframes leo-swarm-blink{50%{opacity:0}}",
      "#leo-swarm-hud{position:fixed;z-index:2147482700;left:12px;top:12px;width:min(330px,calc(100vw - 24px));padding:10px 12px;border:1px solid #d6b56d77;border-radius:8px;background:rgba(8,8,8,.94);color:#f5f0e5;font:10px/1.5 Arial;letter-spacing:.7px;backdrop-filter:blur(14px);pointer-events:auto;box-shadow:0 10px 35px #0008}",
      "#leo-swarm-hud strong{display:block;color:#d6b56d;font-size:9px;letter-spacing:2px;margin-bottom:3px}",
      "#leo-swarm-status{color:#c8c0b0;min-height:15px;letter-spacing:.2px}",
      "#leo-swarm-hud .swarm-bar{height:2px;background:#302a20;margin:8px 0;overflow:hidden}",
      "#leo-swarm-hud .swarm-bar i{display:block;height:100%;width:0;background:#d6b56d;transition:width .18s}",
      "#leo-swarm-hud .swarm-controls{display:flex;gap:5px;flex-wrap:wrap}",
      "#leo-swarm-hud button,#leo-swarm-finish button{border:1px solid #75613d;background:#17140e;color:#e9d6a8;border-radius:4px;padding:5px 8px;font:700 9px Arial;letter-spacing:.4px}",
      "#leo-swarm-hud button.on{background:#d6b56d;color:#080808}",
      "#leo-swarm-finish{position:fixed;inset:0;z-index:2147482650;display:grid;place-items:center;background:rgba(8,8,8,.2);opacity:0;pointer-events:none;transition:opacity .35s}",
      "#leo-swarm-finish.show{opacity:1;pointer-events:auto}",
      "#leo-swarm-finish>div{padding:22px 26px;text-align:center;background:#0b0a08ed;border:1px solid #d6b56d88;border-radius:8px;box-shadow:0 15px 55px #0009}",
      "#leo-swarm-finish b{display:block;color:#d6b56d;font:700 10px Arial;letter-spacing:3px;margin-bottom:10px}",
      "#leo-swarm-finish span{font:11px Arial;color:#eee}",
      "@media(max-width:600px){#leo-swarm-hud{left:7px;top:7px;width:min(300px,calc(100vw - 14px));padding:8px 9px}.leo-swarm-cursor,.leo-swarm-cursor svg{width:17px;height:24px}}"
    ].join("");
    document.head.appendChild(style);
  }

  function ui(st) {
    styles();
    const stage = document.createElement("div");
    stage.id = "leo-swarm-stage";
    stage.style.height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight) + "px";
    document.body.appendChild(stage);
    st.stage = stage;

    const layer = document.createElement("div");
    layer.id = "leo-swarm-agents";
    document.body.appendChild(layer);
    st.agentLayer = layer;

    const hud = document.createElement("div");
    hud.id = "leo-swarm-hud";
    hud.innerHTML = '<strong>LEO / SWARM REBUILD</strong><div id="leo-swarm-status">Menganalisis layout portfolio…</div><div class="swarm-bar"><i></i></div><div class="swarm-controls"><button data-speed="0.9">0.9×</button><button data-speed="1" class="on">1.0×</button><button data-speed="1.2">1.2×</button><button data-sound="1">SOUND OFF</button><button data-auto="1">AUTO SCROLL ON</button><button data-live="1">GO LIVE</button></div>';
    document.body.appendChild(hud);
    st.hud = hud;

    const finish = document.createElement("div");
    finish.id = "leo-swarm-finish";
    finish.innerHTML = '<div><b>PORTFOLIO REBUILT</b><span>Every section assembled by the swarm.</span><p><button data-replay="1">REPLAY</button> <button data-live="1">GO LIVE</button></p></div>';
    document.body.appendChild(finish);
    st.finish = finish;

    hud.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.speed) {
        st.speed = Number(b.dataset.speed);
        hud.querySelectorAll("[data-speed]").forEach(x => x.classList.toggle("on", x === b));
      }
      if (b.dataset.sound) {
        st.sound = !st.sound;
        b.textContent = st.sound ? "SOUND ON" : "SOUND OFF";
        b.classList.toggle("on", st.sound);
      }
      if (b.dataset.auto) {
        st.auto = !st.auto;
        b.textContent = st.auto ? "AUTO SCROLL ON" : "AUTO SCROLL PAUSED";
        b.classList.toggle("on", st.auto);
      }
      if (b.dataset.live) goLive(st);
    });

    finish.addEventListener("click", e => {
      if (e.target.closest("[data-replay]")) {
        restore(st);
        setTimeout(run, 180);
      } else if (e.target.closest("[data-live]")) goLive(st);
    });
  }

  function status(st, value) {
    const el = st.hud && st.hud.querySelector("#leo-swarm-status");
    if (el) el.textContent = value;
  }

  function snapshot(st) {
    const roots = Array.from(document.body.children).filter(el => el.hasAttribute("data-swarm-root"));
    if (!roots.length) throw new Error("Portfolio belum memiliki data-swarm-root.");

    st.sourceFor = new WeakMap();
    roots.forEach((original, index) => {
      const r = original.getBoundingClientRect();
      original.setAttribute("data-leo-swarm-hidden", "1");

      const clone = original.cloneNode(true);
      clone.removeAttribute("data-swarm-root");
      clone.removeAttribute("data-leo-swarm-hidden");
      const sourceNodes = [original, ...original.querySelectorAll("*")];
      const clonedNodes = [clone, ...clone.querySelectorAll("*")];
      sourceNodes.forEach((sourceNode, nodeIndex) => {
        if (clonedNodes[nodeIndex]) st.sourceFor.set(clonedNodes[nodeIndex], sourceNode);
      });
      clone.classList.remove("reveal", "visible");
      clone.querySelectorAll(".reveal,.visible").forEach(el => el.classList.remove("reveal", "visible"));
      clone.querySelectorAll("script,style").forEach(el => el.remove());
      clone.querySelectorAll("[onclick]").forEach(el => el.removeAttribute("onclick"));
      clone.querySelectorAll("img").forEach(img => {
        img.setAttribute("draggable", "false");
        img.loading = "eager";
      });

      const wrap = document.createElement("div");
      wrap.className = "swarm-root";
      wrap.style.top = (r.top + window.scrollY) + "px";
      wrap.style.width = document.documentElement.clientWidth + "px";
      if (original.tagName === "HEADER") {
        clone.style.setProperty("position", "fixed", "important");
        clone.style.setProperty("top", "0", "important");
        clone.style.setProperty("left", "0", "important");
      }
      clone.style.setProperty("width", "100%", "important");
      wrap.appendChild(clone);
      st.stage.appendChild(wrap);


      // Break each major card/module into visible sub-jobs. The outer card is
      // assembled first; its own image, heading, labels and copy then become
      // separate tasks in the same shared swarm queue.
      const moduleSelector = ".hero-content,.hero-text,.hero-photo-wrap,.hero-photo-frame,.hero .buttons,.about-content,.about-photo-frame,.card,.skill-item,.timeline-item,.engineering-card,.workflow-step,.toolkit-item,.documentation-category,.documentation-gallery,.project-work-notes,.project-box,.instagram-profile,.contact-buttons .btn";
      const detailSelector = "h1,h3,h4,p,small,strong,span,img,button,figcaption,.tagline,.gold-line,.hero-description,.card-number,.card-hint,.card-detail,.engineering-copy,.instagram-cover,.instagram-details";
      clone.querySelectorAll(moduleSelector).forEach(module => {
        module.querySelectorAll(detailSelector).forEach(part => {
          if (!part.hasAttribute("data-swarm-item")) {
            part.setAttribute("data-swarm-item", "CARD DETAIL");
          }
        });
      });

      const items = Array.from(clone.querySelectorAll("[data-swarm-item]"));
      items.forEach((el, itemIndex) => {
        const rect = el.getBoundingClientRect();
        // Hidden zero-size markers cannot be animated; reveal them immediately
        // so they never remain invisible after the rebuild.
        if (rect.width < 3 || rect.height < 3) {
          el.classList.add("swarm-built");
          return;
        }
        st.tasks.push({el, order:index * 1000 + itemIndex});
      });
    });

    st.tasks.sort((a,b) => {
      const at = a.el.getBoundingClientRect().top + window.scrollY;
      const bt = b.el.getBoundingClientRect().top + window.scrollY;
      return at - bt || a.order - b.order;
    });
    document.body.classList.add("leo-swarm-running");
  }

  function createAgents(st) {
    const handoff = window.__leoSwarmCursorPool;
    for (let i = 0; i < st.agentCount; i++) {
      let el, x, y;
      if (handoff && handoff.cursors && handoff.cursors[i]) {
        const cursor = handoff.cursors[i];
        el = cursor.el;
        const rect = el.getBoundingClientRect();
        x = rect.left;
        y = rect.top;
        el.className = "leo-swarm-cursor";
        el.style.setProperty("--cursor-color", cursor.color || colors[i]);
        el.style.left = "0px";
        el.style.top = "0px";
        el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
        el.style.opacity = "1";
        st.agentLayer.appendChild(el);
      } else {
        el = document.createElement("div");
        el.className = "leo-swarm-cursor";
        el.style.setProperty("--cursor-color", colors[i]);
        el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
        st.agentLayer.appendChild(el);
        x = innerWidth * (0.08 + (i % 4) * 0.27);
        y = innerHeight * (0.18 + Math.floor(i / 4) * 0.25);
        el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      }
      st.agents.push({el, x, y, color:colors[i % colors.length]});
    }
    if (handoff && handoff.overlay) {
      handoff.cursors.slice(st.agentCount).forEach(cursor => cursor.el.remove());
      handoff.overlay.classList.add("swarm-handoff");
      setTimeout(() => handoff.overlay.remove(), 520);
      delete window.__leoSwarmCursorPool;
    }
  }

  function growSwarm(st, requestedCount = 0) {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const progress = clamp(window.scrollY / maxScroll, 0, 1);
    const scrollDriven = st.agentCount + Math.floor(progress * (st.maxAgentCount - st.agentCount) * 1.35);
    let desired = Math.min(st.maxAgentCount, Math.max(scrollDriven, requestedCount));
    // Work is dispatched in pairs: one builder and one transfer cursor.
    if (desired % 2) desired = Math.min(st.maxAgentCount, desired + 1);
    while (st.agents.length < desired) {
      const i = st.agents.length;
      const el = document.createElement("div");
      const color = colors[i % colors.length];
      el.className = "leo-swarm-cursor";
      el.style.setProperty("--cursor-color", color);
      el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      el.style.opacity = "0";
      st.agentLayer.appendChild(el);
      const x = innerWidth * (0.12 + (i % 4) * 0.22);
      const y = innerHeight * (0.2 + Math.floor(i / 4) * 0.18);
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      st.agents.push({el, x, y, color});
    }
    if (st.hud) {
      const label = st.hud.querySelector("#leo-swarm-status");
      if (label) label.textContent = st.agents.length + " AI Agent aktif · " + Math.round(progress * 100) + "% halaman dijelajahi";
    }
  }

  function spawnFollowupCursor(st, sourceIndex, completedEl) {
    if (!st.running || st.agents.length >= st.maxAgentCount) return;
    const source = st.agents[sourceIndex];
    const rect = completedEl && completedEl.getBoundingClientRect ? completedEl.getBoundingClientRect() : null;
    const x = source ? source.x : (rect ? rect.left : innerWidth * .5);
    const y = source ? source.y : (rect ? rect.top : innerHeight * .5);
    const index = st.agents.length;
    const color = colors[index % colors.length];
    const el = document.createElement("div");
    el.className = "leo-swarm-cursor";
    el.style.setProperty("--cursor-color", color);
    el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="#fff" stroke="#111" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    el.style.opacity = "0";
    el.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(.62)";
    el.style.transition = "opacity 420ms cubic-bezier(.2,.8,.2,1), transform 520ms cubic-bezier(.16,1,.3,1)";
    st.agentLayer.appendChild(el);
    st.agents.push({el, x, y, color});
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!st.running || !el.isConnected) return;
      el.style.opacity = "1";
      el.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(1)";
    }));
    const label = st.hud && st.hud.querySelector("#leo-swarm-status");
    if (label) label.textContent = st.agents.length + " AI Agent aktif · cursor baru bergabung ke swarm";
  }

  async function animateAboutNameAlongsideTheme(st, clickAgentIndex) {
    const name = st.stage.querySelector(".hero-text h1");
    if (!name || name.classList.contains("swarm-built") || st.agents.length < 2) return;
    const nameAgentIndex = (clickAgentIndex + 1) % st.agents.length;
    const agent = st.agents[nameAgentIndex];
    const rect = name.getBoundingClientRect();
    const left = clamp(rect.left, 2, Math.max(2, innerWidth - 2));
    const top = clamp(rect.top, 2, Math.max(2, innerHeight - 2));
    status(st, "Cursor kedua sedang mengetik nama lengkap Leonardo Guruh Kencana pada judul utama, terpisah dari cursor klik tema.");
    await move(st, nameAgentIndex, left, top);
    if (!st.running) return;
    const frame = ghost(st, left, top, Math.max(3,rect.width), Math.max(3,rect.height), agent.color);
    await move(st, nameAgentIndex, clamp(rect.right,2,innerWidth-2), clamp(rect.bottom,2,innerHeight-2));
    await wait(90/st.speed);
    frame.remove();
    await typeLayer(st, {el:name}, rect.left, rect.top, rect.width, rect.height, agent.color);
    name.classList.add("swarm-built");
    name.querySelectorAll("[data-swarm-item]").forEach(child => child.classList.add("swarm-built"));
    st.done++;
    const bar = st.hud.querySelector(".swarm-bar i");
    if (bar) bar.style.width = (st.done / st.total * 100) + "%";
    status(st, "Nama lengkap Leonardo Guruh Kencana selesai diketik oleh cursor tersendiri.");
  }

  async function animateHeroSupportingParts(st, clickCursorIndex) {
    const selectors = [".tagline", ".gold-line", ".hero-description", ".hero .buttons"];
    const targets = selectors.map(selector => st.stage.querySelector(selector)).filter(Boolean);
    const reserved = new Set([clickCursorIndex, (clickCursorIndex + 1) % st.agents.length]);
    const available = [];
    for (let i = 0; i < st.agents.length && available.length < targets.length; i++) {
      if (!reserved.has(i)) available.push(i);
    }
    await Promise.all(targets.map(async (el, index) => {
      if (el.classList.contains("swarm-built")) return;
      const agentIndex = available[index] ?? ((clickCursorIndex + index + 2) % st.agents.length);
      const rect = el.getBoundingClientRect();
      if (rect.width < 3 || rect.height < 3) { el.classList.add("swarm-built"); return; }
      const left = clamp(rect.left, 8, Math.max(8, innerWidth - 8));
      const top = clamp(rect.top, 8, Math.max(8, innerHeight - 8));
      const right = clamp(rect.right, 8, Math.max(8, innerWidth - 8));
      const bottom = clamp(rect.bottom, 8, Math.max(8, innerHeight - 8));
      const worker = st.agents[agentIndex];
      worker.el.style.opacity = "1";
      await move(st, agentIndex, left, top);
      if (!st.running) return;
      const frame = ghost(st, left, top, Math.max(3,Math.abs(right-left)), Math.max(3,Math.abs(bottom-top)), worker.color);
      await move(st, agentIndex, right, bottom);
      await wait(65/st.speed);
      frame.remove();
      if (el.matches(".tagline,.hero-description")) {
        await typeLayer(st, {el}, rect.left, rect.top, rect.width, rect.height, worker.color);
      }
      el.classList.add("swarm-built");
      st.done++;
      const bar = st.hud.querySelector(".swarm-bar i");
      if (bar) bar.style.width = (st.done / st.total * 100) + "%";
      status(st, "Cursor tambahan menyusun "+(el.classList.contains("tagline") ? "tagline" : el.classList.contains("gold-line") ? "aksen identitas" : el.classList.contains("hero-description") ? "deskripsi profil" : "tombol navigasi")+" secara bersamaan.");
      worker.el.style.opacity = "0";
    }));
  }

  async function demonstrateThemeSwitch(st, agentIndex = 0) {
    // Reserve separate agents: one dedicated to clicking the theme control, another to typing the name.
    growSwarm(st, 8);
    const clickCursorIndex = (agentIndex + 2) % st.agents.length;
    // Uses the first portrait in the hero section; the page click handler switches theme for this image too.
    const target = st.stage.querySelector(".hero-photo") || document.querySelector(".hero-photo");
    if (!target || !st.agents.length) return;

    const root = document.documentElement;
    const themeColor = document.querySelector('meta[name="theme-color"]');
    const rect = target.getBoundingClientRect();
    const x = rect.left + rect.width * 0.52;
    const y = rect.top + rect.height * 0.52;
    const agent = st.agents[clickCursorIndex];

    const note = document.createElement("div");
    note.className = "leo-theme-tutorial-note";
    note.textContent = "TUTORIAL TEMA · KLIK FOTO UNTUK MENGUBAH TAMPILAN";
    Object.assign(note.style, {
      position:"fixed", left:"50%", bottom:"22px", transform:"translateX(-50%)",
      zIndex:"1000002", padding:"11px 16px",
      border:"1px solid rgba(214,181,109,.65)", borderRadius:"999px",
      background:"rgba(8,8,8,.92)", color:"#f0d99c",
      font:"600 11px/1.4 Arial,sans-serif", letterSpacing:".12em",
      textAlign:"center", boxShadow:"0 8px 30px rgba(0,0,0,.38)",
      maxWidth:"calc(100vw - 32px)", pointerEvents:"none",
      opacity:"0", transition:"opacity .25s ease"
    });
    document.body.appendChild(note);
    const say = async message => {
      note.textContent = message;
      note.style.opacity = "1";
      status(st, message);
      await wait(250);
    };
    const nameWork = animateAboutNameAlongsideTheme(st, clickCursorIndex);
    const supportingWork = animateHeroSupportingParts(st, clickCursorIndex);
    const clickPhoto = async () => {
      agent.el.style.transition = "transform .16s ease, opacity .18s ease";
      agent.el.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(.82)";
      // Layered water ripple: expanding surface rings, a soft splash, and droplets.
      const water = document.createElement("div");
      Object.assign(water.style, {
        position:"fixed", left:x+"px", top:y+"px", width:"1px", height:"1px",
        pointerEvents:"none", zIndex:"1000003", overflow:"visible"
      });
      document.body.appendChild(water);

      const rings = [];
      [0, 115, 235].forEach((delay, index) => {
        const ring = document.createElement("span");
        Object.assign(ring.style, {
          position:"absolute", left:"-9px", top:"-9px", width:"18px", height:"18px",
          border:(index === 0 ? "2px" : "1.5px")+" solid "+(index === 0 ? "rgba(214,181,109,.95)" : "rgba(190,224,235,.78)"),
          borderRadius:"50%", boxSizing:"border-box",
          boxShadow:"0 0 12px rgba(160,215,235,.35), inset 0 0 7px rgba(190,224,235,.22)",
          opacity:"0", transform:"scale(.15)"
        });
        water.appendChild(ring);
        rings.push({el:ring,delay});
      });

      const splash = document.createElement("span");
      Object.assign(splash.style, {
        position:"absolute", left:"-17px", top:"-17px", width:"34px", height:"34px",
        borderRadius:"50%",
        background:"radial-gradient(circle, rgba(230,246,255,.82) 0%, rgba(153,211,230,.42) 28%, rgba(214,181,109,.2) 52%, transparent 72%)",
        filter:"blur(1px)", opacity:"0", transform:"scale(.2)"
      });
      water.appendChild(splash);

      const droplets = [];
      for (let i=0; i<8; i++) {
        const drop = document.createElement("i");
        const angle = (Math.PI*2*i/8) + (i%2 ? .16 : 0);
        const distance = 25 + (i%3)*9;
        Object.assign(drop.style, {
          position:"absolute", left:"-3px", top:"-3px", width:(i%3===0 ? "5px":"3px"),
          height:(i%3===0 ? "7px":"4px"), borderRadius:"70% 30% 65% 35%",
          background:"rgba(205,235,245,.9)", boxShadow:"0 0 7px rgba(170,220,240,.65)",
          opacity:"0", transform:"translate(0,0) scale(.3)"
        });
        water.appendChild(drop);
        droplets.push({el:drop,dx:Math.cos(angle)*distance,dy:Math.sin(angle)*distance});
      }

      // Start the ripples with CSS transitions so the water effect is visible
      // consistently even when Web Animations API support is limited.
      water.style.zIndex = "2147483600";
      water.style.isolation = "isolate";
      requestAnimationFrame(() => {
        rings.forEach(({el,delay}, index) => {
          setTimeout(() => {
            el.style.transition = "transform 980ms cubic-bezier(.12,.62,.24,1), opacity 980ms ease-out";
            el.style.opacity = index === 0 ? ".95" : ".72";
            el.style.transform = "scale(7.4)";
            setTimeout(() => { el.style.opacity = "0"; }, 620);
          }, delay);
        });
        splash.style.transition = "transform 560ms ease-out, opacity 560ms ease-out";
        splash.style.opacity = ".9";
        splash.style.transform = "scale(2.8)";
        setTimeout(() => { splash.style.opacity = "0"; }, 330);
        droplets.forEach(({el,dx,dy},index) => {
          setTimeout(() => {
            el.style.transition = "transform 560ms cubic-bezier(.16,.7,.3,1), opacity 560ms ease-out";
            el.style.opacity = ".95";
            el.style.transform = "translate("+dx+"px,"+dy+"px) scale(.35)";
            setTimeout(() => { el.style.opacity = "0"; }, 330);
          }, index*9);
        });
      });

      await wait(85);
      target.click();
      await wait(180);
      agent.el.style.transform = "translate3d("+x+"px,"+y+"px,0) scale(1)";
      await wait(760);
      water.remove();
      agent.el.style.transform = "translate3d(" + x + "px," + y + "px,0) scale(1)";
      await wait(250);
      return root.dataset.theme;
    };

    agent.el.style.opacity = "1";
    await say("TEMA HITAM AKTIF · AGENT MENDEKATI FOTO PROFIL");
    await move(st, agentIndex, x, y);
    await say("KLIK 1 · MENGUBAH PORTOFOLIO KE TEMA PUTIH");
    const firstTheme = await clickPhoto();
    if (firstTheme !== "light") {
      root.dataset.theme = "light";
      if (themeColor) themeColor.setAttribute("content", "#f4f4f1");
    }
    await wait(1050);
    await say("TEMA PUTIH AKTIF · TAMPILAN BERUBAH SECARA MENYELURUH");
    await wait(850);
    await say("KLIK 2 · MENGEMBALIKAN PORTOFOLIO KE TEMA HITAM");
    const secondTheme = await clickPhoto();
    await Promise.all([nameWork, supportingWork]);
    if (secondTheme !== "dark") {
      root.dataset.theme = "dark";
      if (themeColor) themeColor.setAttribute("content", "#080808");
    }
    await wait(850);
    note.style.opacity = "0";
    await wait(300);
    note.remove();
    agent.el.style.opacity = "0";
    status(st, "Tutorial tema selesai · klik foto profil untuk mengganti tema kapan saja.");
    await wait(300);
  }

  function move(st, index, x, y) {
    const a = st.agents[index % st.agents.length];
    const sx = a.x, sy = a.y;
    const distance = Math.hypot(x - sx, y - sy);
    const duration = clamp(distance / (st.speed * 2.2), 220, 780);
    a.el.style.opacity = "1";
    const start = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        if (!st.running) return resolve();
        const p = clamp((now - start) / duration, 0, 1);
        const ease = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        a.x = sx + (x - sx) * ease;
        a.y = sy + (y - sy) * ease;
        a.el.style.transform = "translate3d(" + a.x + "px," + a.y + "px,0)";
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  function scrollToTask(st, rect) {
    if (!st.auto) return Promise.resolve();
    const safeTop = Math.max(82, innerHeight * 0.16);
    const safeBottom = innerHeight * 0.78;
    let target = window.scrollY;
    if (rect.top < safeTop || rect.bottom > safeBottom) {
      const desiredTop = Math.max(0, innerHeight * 0.27);
      target = Math.max(0, window.scrollY + rect.top - desiredTop);
    }
    if (Math.abs(target - window.scrollY) < 12) return Promise.resolve();

    const from = window.scrollY;
    const delta = target - from;
    const duration = clamp(Math.abs(delta) * 0.55, 420, 1100) / Math.max(.9, st.speed);
    const start = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        if (!st.running) return resolve();
        const p = clamp((now - start) / duration, 0, 1);
        const ease = p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p+2,3)/2;
        window.scrollTo(0, from + delta * ease);
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  function ghost(st, x, y, w, h, color) {
    const el = document.createElement("div");
    el.className = "leo-swarm-ghost";
    el.style.setProperty("--cursor-color", color);
    Object.assign(el.style, {
      left:x+"px", top:y+"px", width:"1px", height:"1px",
      background:"linear-gradient(135deg,rgba(130,130,130,.18),rgba(130,130,130,.07))",
      transformOrigin:"top left"
    });
    el.dataset.size = "0 × 0";
    st.agentLayer.appendChild(el);
    requestAnimationFrame(() => {
      el.style.transition = "width "+(190/st.speed)+"ms cubic-bezier(.2,.8,.2,1),height "+(260/st.speed)+"ms cubic-bezier(.2,.8,.2,1)";
      el.style.width = w+"px";
      el.style.height = h+"px";
      el.dataset.size = Math.round(w)+" × "+Math.round(h);
    });
    return el;
  }

  async function typeLayer(st, task, x, y, width, height, color, writerIndex) {
    const text = (task.el.innerText || task.el.textContent || "").trim().replace(/\s+/g, " ");
    if (!text || text.length > 420) return;
    const cs = getComputedStyle(task.el);
    const target = task.el;
    const targetVisibility = target.style.visibility;
    target.style.setProperty("visibility","hidden","important");

    // Cursor 1 writes the finished sentence on a nearby work surface.
    const typing = document.createElement("div");
    typing.className = "leo-swarm-typing";
    typing.style.setProperty("--cursor-color", color);
    const stageLeft = clamp(x, 8, Math.max(8, innerWidth - Math.min(width, innerWidth-16)-8));
    const stageTop = clamp(y + Math.min(Math.max(height,28),46), 8, Math.max(8, innerHeight-32));
    Object.assign(typing.style, {
      left:stageLeft+"px", top:stageTop+"px", width:Math.max(50, Math.min(width, innerWidth-stageLeft-8))+"px",
      maxHeight:Math.max(24,height)+"px", color:cs.color, font:cs.font,
      lineHeight:cs.lineHeight, letterSpacing:cs.letterSpacing,
      background:"transparent", borderLeft:"none", padding:"0",
      textShadow:"none", filter:"none", boxShadow:"none", opacity:"1"
    });
    st.agentLayer.appendChild(typing);
    const stride = Math.max(1, Math.ceil(text.length / 48));
    for (let i = stride; i <= text.length && st.running; i += stride) {
      typing.textContent = text.slice(0, i);
      await wait(6 / st.speed);
    }
    typing.textContent = text;
    await wait(35 / st.speed);
    if (!st.running) { typing.remove(); target.style.visibility=targetVisibility; return; }

    // Cursor 2 takes the completed sentence and moves it into its final slot.
    const moverIndex = (writerIndex + 1) % st.agents.length;
    const mover = st.agents[moverIndex];
    status(st,"Cursor "+(writerIndex+1)+" selesai menulis. Cursor "+(moverIndex+1)+" mengambil kalimat dan memindahkannya ke posisi akhir.");
    await move(st,moverIndex,stageLeft+Math.min(20,width*.15),stageTop+8);
    if (!st.running) { typing.remove(); target.style.visibility=targetVisibility; return; }
    const duration=560/st.speed;
    typing.style.transition="left "+duration+"ms cubic-bezier(.22,.72,.18,1),top "+duration+"ms cubic-bezier(.22,.72,.18,1)";
    typing.style.left=x+"px";
    typing.style.top=y+"px";
    await Promise.all([
      move(st,moverIndex,x+Math.min(20,width*.15),y+8),
      wait(duration+25)
    ]);
    typing.remove();
    target.style.visibility=targetVisibility;
  }

  async function replicateDocumentationPanel(st, panel, agentIndex) {
    if (!panel) return;
    let team = st.replicaPanels.get(panel);
    if (!team) {
      // The first cursor assigned to each gallery becomes that column's
      // temporary lead. Leadership is decided independently per column,
      // so no single cursor is the permanent master of the whole section.
      team = {leader:agentIndex, participants:new Set([agentIndex])};
      st.replicaPanels.set(panel, team);
      status(st, "AI Agent "+(agentIndex+1)+" memimpin pembangunan kolom ini · tim lain siap mereplikasi dan mengadaptasi.");
      return;
    }
    if (team.participants.has(agentIndex)) return;
    team.participants.add(agentIndex);

    const galleries = Array.from(st.stage.querySelectorAll("#project-gallery, #network-gallery"));
    const source = galleries.find(el => el !== panel && el.classList.contains("swarm-built")) || panel;
    const from = source.getBoundingClientRect();
    const to = panel.getBoundingClientRect();
    const color = st.agents[agentIndex % st.agents.length].color;
    const copy = document.createElement("div");
    copy.className = "leo-swarm-ghost";
    copy.style.setProperty("--cursor-color", color);
    Object.assign(copy.style, {
      left:from.left+"px", top:from.top+"px",
      width:from.width+"px", height:from.height+"px",
      opacity:"0.82", borderStyle:"dashed",
      transition:"left "+(520/st.speed)+"ms cubic-bezier(.2,.8,.2,1),top "+(520/st.speed)+"ms cubic-bezier(.2,.8,.2,1),width "+(520/st.speed)+"ms ease,height "+(520/st.speed)+"ms ease,opacity .3s ease"
    });
    copy.dataset.size = "AGENT "+(agentIndex+1)+" · REPLICATE";
    st.agentLayer.appendChild(copy);
    status(st, "AI Agent "+(agentIndex+1)+" menyalin blueprint Agent "+(team.leader+1)+" pada kolom ini, lalu mengadaptasi kontennya.");
    await move(st, agentIndex, from.left+from.width*.5, from.top+from.height*.5);
    await wait(90/st.speed);
    copy.style.left=to.left+"px";
    copy.style.top=to.top+"px";
    copy.style.width=to.width+"px";
    copy.style.height=to.height+"px";
    await move(st, agentIndex, to.left+to.width*.5, to.top+Math.min(45,to.height*.25));
    await wait(420/st.speed);
    copy.style.opacity="0";
    await wait(160);
    copy.remove();
  }
  async function animateComponentPaste(st, panel, agentIndex) {
    const source = st.sourceFor && st.sourceFor.get(panel);
    if (!source) return;
    const targetRect = panel.getBoundingClientRect();
    const sourceRect = source.getBoundingClientRect();
    if (targetRect.width < 4 || targetRect.height < 4 || sourceRect.width < 4 || sourceRect.height < 4) return;

    // Copy only this exact source node. Nested swarm tasks are deliberately
    // excluded so their own cursors can copy/build them later, one by one.
    const copy = source.cloneNode(true);
    copy.removeAttribute("id");
    copy.removeAttribute("data-swarm-root");
    copy.removeAttribute("data-swarm-item");
    copy.removeAttribute("data-leo-swarm-hidden");
    copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));

    // Preserve the source's real rendered appearance while removing every
    // blur, filter, shadow and fade from the moving copy.
    const sourceNodes = [source, ...source.querySelectorAll("*")];
    const copyNodes = [copy, ...copy.querySelectorAll("*")];
    sourceNodes.forEach((node, i) => {
      const target = copyNodes[i];
      if (!target) return;
      const cs = getComputedStyle(node);
      for (let k = 0; k < cs.length; k++) {
        const prop = cs[k];
        if (prop === "filter" || prop === "backdrop-filter" || prop === "box-shadow" ||
            prop === "text-shadow" || prop === "opacity" || prop === "transition" ||
            prop === "animation" || prop === "will-change") continue;
        target.style.setProperty(prop, cs.getPropertyValue(prop));
      }
      target.style.setProperty("visibility", "visible", "important");
      target.style.setProperty("filter", "none", "important");
      target.style.setProperty("backdrop-filter", "none", "important");
      target.style.setProperty("box-shadow", "none", "important");
      target.style.setProperty("text-shadow", "none", "important");
      target.style.setProperty("opacity", "1", "important");
      target.style.setProperty("transition", "none", "important");
      target.style.setProperty("animation", "none", "important");
    });
    // Remove non-visual/media nodes only after source/clone style pairing.
    copy.querySelectorAll("video,audio,iframe,script,style,[data-swarm-item]").forEach(node => node.remove());
    copy.classList.add("leo-swarm-copy-in-motion");
    // Keep the parent shell only; nested items are queued for their own cursor passes.

    Object.assign(copy.style, {
      position:"fixed", left:sourceRect.left+"px", top:sourceRect.top+"px",
      width:sourceRect.width+"px", height:sourceRect.height+"px",
      minWidth:"0", maxWidth:"none", minHeight:"0", maxHeight:"none",
      margin:"0", boxSizing:"border-box", overflow:"hidden",
      zIndex:"2147482620", visibility:"visible", opacity:"1",
      filter:"none", backdropFilter:"none", boxShadow:"none", textShadow:"none",
      transform:"none", pointerEvents:"none", transition:"none"
    });
    st.agentLayer.appendChild(copy);

    status(st,"Cursor "+(agentIndex+1)+" selesai menyusun komponen. Cursor "+(((agentIndex+1)%st.agents.length)+1)+" mengambil hasilnya dan memindahkannya ke posisi akhir.");
    const grabX = sourceRect.left + Math.min(18, sourceRect.width * .15);
    const grabY = sourceRect.top + Math.min(16, sourceRect.height * .2);
    await move(st, (agentIndex + 1) % st.agents.length, grabX, grabY);
    if (!st.running) { copy.remove(); return; }
    await wait(100 / st.speed);

    const duration = 680 / st.speed;
    copy.style.transition = "left "+duration+"ms cubic-bezier(.22,.72,.18,1),top "+duration+"ms cubic-bezier(.22,.72,.18,1),width "+duration+"ms cubic-bezier(.22,.72,.18,1),height "+duration+"ms cubic-bezier(.22,.72,.18,1)";
    copy.style.left = targetRect.left+"px";
    copy.style.top = targetRect.top+"px";
    copy.style.width = targetRect.width+"px";
    copy.style.height = targetRect.height+"px";
    await Promise.all([
      move(st, (agentIndex + 1) % st.agents.length, targetRect.left + Math.min(18,targetRect.width*.15), targetRect.top + Math.min(16,targetRect.height*.2)),
      wait(duration + 30)
    ]);
    copy.remove();
  }

  async function copyDocumentationImage(st, task, agentIndex) {
    const img = task.el;
    const src = img.currentSrc || img.src || img.getAttribute("src");
    if (!src) return false;

    const source = st.sourceFor && st.sourceFor.get(img);
    const sourceRect = source ? source.getBoundingClientRect() : img.getBoundingClientRect();
    const targetRect = img.getBoundingClientRect();
    if (sourceRect.width < 3 || sourceRect.height < 3 || targetRect.width < 3 || targetRect.height < 3) return false;

    const copy = document.createElement("img");
    copy.className = "leo-swarm-image-copy";
    copy.alt = img.alt || "Project documentation image";
    copy.src = source ? (source.currentSrc || source.src || src) : src;
    Object.assign(copy.style, {
      left:sourceRect.left+"px", top:sourceRect.top+"px",
      width:sourceRect.width+"px", height:sourceRect.height+"px",
      opacity:"1", transition:"none", objectFit:getComputedStyle(img).objectFit,
      border:"1px solid #d6b56d", boxShadow:"none", filter:"none"
    });
    st.agentLayer.appendChild(copy);

    status(st,"Cursor "+(agentIndex+1)+" menyiapkan foto. Cursor "+(((agentIndex+1)%st.agents.length)+1)+" memindahkan foto ke kotak tujuan.");
    await move(st, (agentIndex + 1) % st.agents.length,
      sourceRect.left + Math.min(18,sourceRect.width*.15),
      sourceRect.top + Math.min(16,sourceRect.height*.2));
    try {
      if (copy.decode) await copy.decode();
      else if (!copy.complete) await new Promise(resolve => {
        copy.onload = resolve; copy.onerror = resolve;
      });
    } catch (_) {}

    if (!st.running) { copy.remove(); return false; }
    const duration = 620 / st.speed;
    copy.style.transition = "left "+duration+"ms cubic-bezier(.22,.72,.18,1),top "+duration+"ms cubic-bezier(.22,.72,.18,1),width "+duration+"ms cubic-bezier(.22,.72,.18,1),height "+duration+"ms cubic-bezier(.22,.72,.18,1)";
    copy.style.left = targetRect.left+"px";
    copy.style.top = targetRect.top+"px";
    copy.style.width = targetRect.width+"px";
    copy.style.height = targetRect.height+"px";
    await Promise.all([
      move(st, (agentIndex + 1) % st.agents.length,
        targetRect.left + Math.min(18,targetRect.width*.15),
        targetRect.top + Math.min(16,targetRect.height*.2)),
      wait(duration + 30)
    ]);
    img.classList.add("swarm-built");
    copy.remove();
    return true;
  }

  async function animateDocumentationTeam(st, panel, leaderIndex) {
    if (!panel || !st.agents.length) return;
    const count = st.agents.length;
    const team = st.replicaPanels.get(panel) || {leader:leaderIndex, participants:new Set([leaderIndex])};
    st.replicaPanels.set(panel, team);

    const paragraphs = Array.from(panel.querySelectorAll("p, figcaption, .project-work-notes, .documentation-copy"))
      .filter(el => (el.innerText || el.textContent || "").trim().length > 12);
    const textTarget = paragraphs[0] || panel.querySelector("h3,h4");
    const copyIndex = (leaderIndex + 1) % count;
    const typeIndex = (leaderIndex + 2) % count;
    const targetRect = panel.getBoundingClientRect();
    const centerX = targetRect.left + targetRect.width * .5;
    const centerY = targetRect.top + targetRect.height * .5;

    // A second agent copies the neighboring column blueprint after the lead
    // cursor finishes placing this column.
    const copyWork = (async () => {
      if (count < 2 || team.participants.has(copyIndex)) return;
      await replicateDocumentationPanel(st, panel, copyIndex);
    })();

    // A third agent types a short explanation inside the newly built column.
    const typeWork = (async () => {
      if (!textTarget || (count > 2 && typeIndex === copyIndex)) return;
      const rect = textTarget.getBoundingClientRect();
      const x = clamp(rect.left + Math.min(18, rect.width * .12), 5, innerWidth - 55);
      const y = clamp(rect.top + Math.min(18, rect.height * .22), 5, innerHeight - 30);
      await move(st, typeIndex, x, y);
      await typeLayer(st, {el:textTarget}, x, y, Math.max(55, Math.min(rect.width, innerWidth - x)), Math.max(24, rect.height), st.agents[typeIndex].color);
      status(st, "AI Agent "+(typeIndex+1)+" sedang mengetik penjelasan di dalam kolom yang telah dibangun.");
    })();

    status(st, "Kolom selesai ditempatkan di tengah · agent lain mulai mengetik dan menyalin layout.");
    if (count > 2) await Promise.all([copyWork, typeWork]);
    else {
      await copyWork;
      await typeWork;
    }
    // Leave the lead cursor at its last real build point. Moving it to the
    // geometric center of a tall gallery can send it below the visible column.
    st.agents[leaderIndex].el.style.opacity = "0";
  }

  async function replicateAboutParagraph(st, target, agentIndex) {
    const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
    const index = paragraphs.indexOf(target);
    if (index <= 0) return;
    const source = paragraphs[index - 1];
    if (!source.classList.contains("swarm-built")) return;

    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const agent = st.agents[agentIndex];
    const copy = document.createElement("div");
    copy.className = "leo-swarm-ghost";
    copy.style.setProperty("--cursor-color", agent.color);
    Object.assign(copy.style, {
      left:from.left+"px", top:from.top+"px",
      width:from.width+"px", height:from.height+"px",
      opacity:"0.88", borderStyle:"dashed",
      transition:"left "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),top "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),width "+(560/st.speed)+"ms ease,height "+(560/st.speed)+"ms ease,opacity .24s ease"
    });
    copy.dataset.size = "PARAGRAPH "+(index+1)+" · COPY LAYOUT";
    st.agentLayer.appendChild(copy);
    status(st, "Cursor lain menyalin susunan paragraf "+index+" ke area paragraf "+(index+1)+", lalu menulis isi berikutnya.");
    await move(st, agentIndex, from.left+Math.min(28,from.width*.15), from.top+Math.min(22,from.height*.3));
    await wait(100/st.speed);
    copy.style.left=to.left+"px";
    copy.style.top=to.top+"px";
    copy.style.width=to.width+"px";
    copy.style.height=to.height+"px";
    await move(st, agentIndex, to.left+Math.min(28,to.width*.15), to.top+Math.min(22,to.height*.3));
    await wait(460/st.speed);
    copy.style.opacity="0";
    await wait(140);
    copy.remove();
  }

  async function build(st, task, agentIndex) {
    if (!st.running || !st.agents.length) return;

    // Each worker keeps its own cursor identity for this component.
    // A visible batch can assign one distinct cursor per component.
    const el = task.el;
    const rect = el.getBoundingClientRect();
    if (rect.width < 3 || rect.height < 3) {
      el.classList.add("swarm-built");
      st.done++;
      return;
    }

    const a = st.agents[agentIndex];
    if (el.matches && el.matches(".about-content p")) {
      await replicateAboutParagraph(st, el, agentIndex);
      if (!st.running) return;
    }
    // Frame the visible portion of the real component. This prevents the
    // lead cursor from being clamped to the bottom of the screen while the
    // outline still represents a much taller off-screen element.
    const x = clamp(rect.left, 8, Math.max(8, innerWidth - 8));
    const y = clamp(rect.top, 8, Math.max(8, innerHeight - 8));
    const right = clamp(rect.right, 8, Math.max(8, innerWidth - 8));
    const bottom = clamp(rect.bottom, 8, Math.max(8, innerHeight - 8));
    const frameLeft = Math.min(x, right);
    const frameTop = Math.min(y, bottom);
    const w = Math.max(3, Math.abs(right - x));
    const h = Math.max(3, Math.abs(bottom - y));

    await move(st, agentIndex, x, y);
    if (!st.running) return;
    const box = ghost(st, frameLeft, frameTop, w, h, a.color);

    // The cursor grabs the top-left corner and drags diagonally to
    // the bottom-right; the border expands automatically with that gesture.
    await move(st, agentIndex, right, bottom);
    await wait(80 / st.speed);
    box.remove();

    if (!st.running) return;

    // Every assigned component gets the same copy-paste treatment:
    // the cursor duplicates its current/original appearance, carries it to
    // the exact target bounds, then the real component is built below.
    if (!(el.matches && el.matches("img"))) {
      await animateComponentPaste(st, el, agentIndex);
    }
    if (!st.running) return;

    // Images are handled by the same assigned cursor, using the exact
    // original image source and target dimensions, anywhere in the page.
    if (el.matches && el.matches("img")) {
      const copied = await copyDocumentationImage(st, task, agentIndex);
      if (copied) {
        el.classList.add("swarm-built");
        st.done++;
        const bar = st.hud.querySelector(".swarm-bar i");
        if (bar) bar.style.width = (st.done / st.total * 100) + "%";
        status(st, "AI Agent " + (agentIndex + 1) + " menempatkan foto asli sesuai ukuran komponennya.");
        // Do not spawn an idle cursor after each task; existing pairs are reused.
        // Start the B/W tutorial immediately after the FIRST hero portrait is placed.
        if (el.matches(".hero-photo") && !st.themeTutorialDone) {
          st.themeTutorialDone = true;
          await demonstrateThemeSwitch(st, agentIndex);
        }
        [agentIndex, (agentIndex + 1) % st.agents.length].forEach(cursorIndex => {
          const cursor = st.agents[cursorIndex];
          cursor.el.style.transition = "opacity .24s ease";
          cursor.el.style.opacity = "0";
        });
        if (st.sound) beep(st);
        await wait(150);
        return;
      }
    }

    // Type only on actual text-bearing elements. Their own bounding box
    // determines the typing area, so nested text gets its own correctly
    // sized cursor pass after its parent column has been framed.
    const isText = el.matches &&
      el.matches(".section-heading,h1,h2,h3,h4,p,li,small,strong,span,a,button,label,figcaption,.tagline,.logo,.card-number,.closing-label,.closing-role,.notes-kicker");
    if (isText) {
      await typeLayer(st, task, rect.left, rect.top, rect.width, rect.height, a.color, agentIndex);
    }

    el.classList.add("swarm-built");
    st.done++;
    [agentIndex, (agentIndex + 1) % st.agents.length].forEach(cursorIndex => {
      const cursor = st.agents[cursorIndex];
      cursor.el.style.transition = "opacity .24s ease";
      cursor.el.style.opacity = "0";
    });
    const bar = st.hud.querySelector(".swarm-bar i");
    if (bar) bar.style.width = (st.done / st.total * 100) + "%";
    status(st, "AI Agent " + (agentIndex + 1) + " menyelesaikan komponen " + Math.round(st.done / st.total * 100) + "%");
    // Reuse the current worker pair for the next round instead of adding idle cursors.
    if (st.sound) beep(st);
    await wait(150);
  }

  function beep(st) {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!st.audio) st.audio = new C();
      const osc = st.audio.createOscillator();
      const gain = st.audio.createGain();
      osc.type = "sine";
      osc.frequency.value = 440 + Math.random() * 420;
      gain.gain.setValueAtTime(.015, st.audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, st.audio.currentTime + .06);
      osc.connect(gain);
      gain.connect(st.audio.destination);
      osc.start();
      osc.stop(st.audio.currentTime + .065);
    } catch (e) {}
  }

  function makeBatch(st, cursor) {
    const first = st.tasks[cursor];
    const firstTop = first.el.getBoundingClientRect().top;
    const batch = [];
    // Keep a small working zone so every agent is operating on visible targets.
    while (cursor < st.tasks.length && batch.length < 18) {
      const task = st.tasks[cursor];
      const top = task.el.getBoundingClientRect().top;
      if (batch.length && top - firstTop > innerHeight * 0.38) break;
      batch.push(task);
      cursor++;
    }
    return {batch, next:cursor};
  }

  async function execute(st) {
    ui(st);
    status(st, "Membuat blueprint layout portfolio…");
    snapshot(st);
    createAgents(st);
    st.total = st.tasks.length;
    if (!st.total) {
      status(st, "Komponen belum ditandai untuk rebuild.");
      return;
    }
    status(st, st.agents.length + " AI Agent mulai membangun komponen portfolio.");
    await wait(220);

    // Mobile and desktop use separate swarm layouts. Work is grouped only
    // by the current viewport so no cursor is sent to an off-screen target
    // and clamped to the bottom edge.
    const pending = st.tasks.slice();
    while (pending.length && st.running) {
      const first = pending[0];
      await scrollToTask(st, first.el.getBoundingClientRect());
      if (!st.running) break;
      growSwarm(st);

      const topLimit = Math.max(18, innerHeight * 0.08);
      const bottomLimit = innerHeight * (st.mobile ? 0.82 : 0.88);
      const firstDocTop = first.el.getBoundingClientRect().top + window.scrollY;
      const batch = [];
      // Keep several rounds of work in the shared queue so fast agents can
      // claim another component immediately instead of stopping after one item.
      const queueCapacity = Math.max(1, Math.floor(st.agents.length / 2));
      for (let i = 0; i < pending.length && batch.length < queueCapacity;) {
        const task = pending[i];
        if (task.el.classList.contains("swarm-built")) { pending.splice(i, 1); continue; }

        // About paragraphs are a hand-off chain: paragraph 2 waits for 1,
        // and paragraph 3 waits for 2, so each next cursor copies a finished layout.
        if (task.el.matches && task.el.matches(".about-content p")) {
          const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
          const paragraphIndex = paragraphs.indexOf(task.el);
          if (paragraphIndex > 0 && !paragraphs[paragraphIndex - 1].classList.contains("swarm-built")) {
            i++;
            continue;
          }
        }

        // Never build a marked child while one of its marked parents is
        // still unfinished. This prevents cursors competing for the same card.
        let parent = task.el.parentElement;
        let blockedByParent = false;
        while (parent && parent !== st.stage) {
          if (parent.matches && parent.matches("[data-swarm-item]") &&
              !parent.classList.contains("swarm-built")) {
            blockedByParent = true;
            break;
          }
          parent = parent.parentElement;
        }
        if (blockedByParent) {
          i++;
          continue;
        }

        const rect = task.el.getBoundingClientRect();
        const docTop = rect.top + window.scrollY;
        if (batch.length && docTop - firstDocTop > innerHeight * (st.mobile ? 0.62 : 0.76)) break;
        if (rect.bottom >= topLimit && rect.top <= bottomLimit) {
          batch.push(task);
          pending.splice(i, 1);
        } else {
          i++;
        }
      }
      if (!batch.length) {
        // A tall gap or unusually large component: bring the next target
        // into the real viewport before assigning it to a cursor.
        // Find the next task whose marked ancestors are already complete.
        // If every child is waiting, prioritize its pending marked parent.
        let readyIndex = pending.findIndex(task => {
          let parent = task.el.parentElement;
          while (parent && parent !== st.stage) {
            if (parent.matches && parent.matches("[data-swarm-item]") &&
                !parent.classList.contains("swarm-built")) return false;
            parent = parent.parentElement;
          }
          return true;
        });
        if (readyIndex < 0) {
          const firstTask = pending[0];
          let parent = firstTask && firstTask.el.parentElement;
          let parentTaskIndex = -1;
          while (parent && parent !== st.stage && parentTaskIndex < 0) {
            if (parent.matches && parent.matches("[data-swarm-item]") &&
                !parent.classList.contains("swarm-built")) {
              parentTaskIndex = pending.findIndex(candidate => candidate.el === parent);
            }
            parent = parent.parentElement;
          }
          readyIndex = parentTaskIndex >= 0 ? parentTaskIndex : 0;
        }
        const task = pending.splice(readyIndex, 1)[0];
        await scrollToTask(st, task.el.getBoundingClientRect());
        if (!st.running) break;
        growSwarm(st, 2);
        st.agents.forEach(agent => { agent.el.style.opacity = "0"; });
        await build(st, task, 0);
        continue;
      }
      // Assign every visible cursor to a distinct component in this work round.
      // Cursors without a task are parked out of sight instead of hovering idle.
      growSwarm(st, Math.min(st.maxAgentCount, batch.length * 2));
      const workers = Math.min(batch.length, Math.floor(st.agents.length / 2));
      st.agents.forEach((agent, index) => {
        agent.el.style.transition = "opacity .18s ease";
        agent.el.style.opacity = index < workers * 2 ? "1" : "0";
      });
      // Each task owns a non-overlapping pair: builder at 2n, mover at 2n+1.
      // Both cursors are hidden after that task and reused in the next round.
      await Promise.all(batch.slice(0, workers).map((task, index) => build(st, task, index * 2)));
    }

    if (!st.running) return;
    st.agents.forEach((a, i) => {
      a.el.style.transition = "opacity .45s ease";
      a.el.style.opacity = "0";
    });
    await wait(420);
    st.finish.classList.add("show");
    status(st, "Design selesai · seluruh swarm menyelesaikan komposisi bersama.");
  }

  function restore(st) {
    document.body.classList.remove("leo-swarm-running");
    document.querySelectorAll("[data-leo-swarm-hidden]").forEach(el => el.removeAttribute("data-leo-swarm-hidden"));
    if (st.stage) st.stage.remove();
    if (st.agentLayer) st.agentLayer.remove();
    if (st.hud) st.hud.remove();
    if (st.finish) st.finish.remove();
    if (st.audio) st.audio.close().catch(() => {});
    st.running = false;
  }

  function goLive(st) {
    restore(st);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  window.LeoSwarmRebuild = {run};
})();