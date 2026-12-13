/* Leo Swarm Rebuild — portfolio-specific modular reconstruction */
(function () {
  "use strict";

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const colors = ["#d6b56d","#f0d99c","#b88c43","#e7ca8d","#c6a15d","#f0d99c","#b88c43","#d6b56d","#f0d99c","#b88c43","#f0d99c","#e7ca8d"];
  let active = null;

  function run() {
    if (active && active.running) return active.promise;
    const st = active = {
      running:true, live:false, liveRaf:0, speed:1.5, auto:true, sound:false, agents:[], tasks:[], nextTaskAgent:0, replicaPanels:new Map(),
      done:0, total:0, mobile:window.matchMedia("(max-width: 700px)").matches, agentCount:window.matchMedia("(max-width: 700px)").matches ? 7 : 16, maxAgentCount:window.matchMedia("(max-width: 700px)").matches ? 8 : 18, stage:null, agentLayer:null, hud:null, finish:null
    };
    st.promise = execute(st).catch(err => {
      console.error("Leo Swarm:", err);
      restore(st);
      // Never leave the visitor trapped behind the initialization layer.
      document.body.classList.remove("leo-init-loading");
      const loader = document.getElementById("swarm-init-loader");
      if (loader) loader.remove();
      window.scrollTo(0, 0);
    }).finally(() => { st.running = false; });
    return st.promise;
  }

  function styles() {
    if (document.getElementById("leo-swarm-styles")) return;
    const style = document.createElement("style");
    style.id = "leo-swarm-styles";
    style.textContent = [
      "#leo-swarm-hud{border-color:#d6b56d88;background:rgba(4,13,27,.96);box-shadow:0 10px 35px #000a,0 0 22px #d6b56d22}",
      "#leo-swarm-hud strong{color:#f0d99c}",
      "#leo-swarm-hud button,#leo-swarm-finish button{border-color:#d6b56d88;background:#151515;color:#f0d99c}",
      "#leo-swarm-hud button.on{background:#d6b56d;color:#04101b}",
      "#leo-swarm-hud .swarm-bar i{background:#d6b56d;box-shadow:0 0 10px #d6b56d}",
      "#leo-swarm-finish>div{border-color:#d6b56d88;background:#061326f2}",
      "#leo-swarm-finish b{color:#f0d99c}",
      "#leo-swarm-stage{position:absolute;left:0;top:0;width:100%;z-index:2147482000;pointer-events:none;overflow:visible;color:#f5f0e5}",
      "#leo-swarm-stage .swarm-root{position:absolute;left:0;width:100%;pointer-events:none}",
      "#leo-swarm-stage .swarm-root>*{pointer-events:none!important}",
      "#leo-swarm-stage [data-swarm-item]{visibility:hidden!important;opacity:0!important}",
      "#leo-swarm-stage [data-swarm-item].swarm-built{visibility:visible!important;opacity:1!important;transition:opacity .2s ease!important}",
      "#leo-swarm-stage [data-swarm-item].swarm-focus-outline{outline:1px solid var(--swarm-focus-color,#d6b56d)!important;outline-offset:3px!important;border-radius:2px;transition:outline-color .12s ease,outline-offset .12s ease!important;}",
      "body.leo-swarm-running>[data-swarm-root]{visibility:hidden!important}",
      "#leo-swarm-agents{position:fixed;inset:0;z-index:2147482500;pointer-events:none;overflow:hidden}",
      ".leo-swarm-cursor{position:absolute;left:0;top:0;width:38px;height:50px;will-change:transform;filter:drop-shadow(0 0 10px var(--cursor-color)) drop-shadow(0 3px 7px #000) drop-shadow(0 0 2px #fff);opacity:1;z-index:2;transition:opacity .18s ease;pointer-events:none}",
      ".leo-swarm-cursor svg{width:38px;height:50px;display:block;overflow:visible}",
      ".leo-swarm-cursor:after{content:attr(data-agent);position:absolute;left:27px;top:32px;padding:5px 8px;border:1px solid var(--cursor-color);border-radius:5px;background:#071321;color:#fff;font:900 10px/1.2 Arial;letter-spacing:1.1px;white-space:nowrap;box-shadow:0 0 0 1px #071321,0 0 18px var(--cursor-color);text-shadow:0 1px 2px #000}",
      '.leo-swarm-cursor:before{content:"";position:absolute;left:11px;top:11px;width:46px;height:46px;border:2px solid var(--cursor-color);border-radius:50%;opacity:.7;transform:translate(-50%,-50%);animation:leo-agent-pulse 1.35s ease-out infinite;pointer-events:none}',
      "@keyframes leo-agent-pulse{0%{transform:translate(-50%,-50%) scale(.25);opacity:.7}100%{transform:translate(-50%,-50%) scale(1.5);opacity:0}}",
      ".leo-agent-target{outline:1px solid rgba(214,181,109,.78)!important;outline-offset:4px!important;box-shadow:0 0 0 3px rgba(214,181,109,.09),0 0 24px rgba(214,181,109,.22)!important;transition:outline .2s ease,box-shadow .2s ease!important}",
      ".leo-swarm-live-selection{position:fixed;z-index:2147482615;border:2px dashed #f0d99c;background:#d6b56d18;box-shadow:0 0 20px #d6b56d55;pointer-events:none;animation:leo-live-select .7s ease-in-out infinite alternate}",
      ".leo-swarm-live-object{position:fixed;z-index:2147482625;overflow:hidden;pointer-events:none;opacity:.82;border:1px solid #f0d99c;border-radius:8px;box-shadow:0 0 28px #d6b56d99,0 14px 40px #000b;transform:scale(.97);transform-origin:top left;transition:left .76s cubic-bezier(.2,.8,.2,1),top .76s cubic-bezier(.2,.8,.2,1),width .76s ease,height .76s ease,opacity .2s ease}",
      ".leo-swarm-live-typing{position:fixed;z-index:2147482630;min-height:1.2em;max-height:3.6em;overflow:hidden;white-space:pre-wrap;background:rgba(2,12,25,.96);border-left:2px solid #f0d99c;padding:3px 5px;box-shadow:0 0 18px #d6b56d66;pointer-events:none}",
      "@keyframes leo-live-select{from{box-shadow:0 0 8px #d6b56d44}to{box-shadow:0 0 24px #d6b56dbb}}",
      ".leo-swarm-ghost{position:fixed;z-index:2147482600;border:1px solid var(--cursor-color);background:rgba(130,130,130,.18);box-shadow:0 0 0 1px #fff1,0 8px 30px #0008;pointer-events:none}",
      ".leo-swarm-image-copy{position:fixed;z-index:2147482610;display:block;object-fit:cover;pointer-events:none;border:1px solid #d6b56d;box-shadow:0 0 22px #d6b56d88,0 12px 32px #000b;border-radius:5px;background:#111;will-change:left,top,width,height,opacity}",
      ".leo-swarm-drag-copy{display:block!important;visibility:visible!important;opacity:1!important;filter:none!important;will-change:left,top,width,height,opacity;pointer-events:none!important;}",
      ".leo-swarm-drag-copy *{visibility:visible!important;opacity:1!important;}",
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
      "@media(max-width:600px){#leo-swarm-hud{left:7px;top:7px;width:min(300px,calc(100vw - 14px));padding:8px 9px}.leo-swarm-cursor,.leo-swarm-cursor svg{width:30px;height:40px}.leo-swarm-cursor:after{left:21px;top:25px;padding:4px 6px;font-size:9px}}"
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
    hud.innerHTML = '<strong>LEO / SWARM REBUILD</strong><div id="leo-swarm-status">Menganalisis layout portfolio…</div><div class="swarm-bar"><i></i></div><div class="swarm-controls"><button data-speed="1.2">1.2×</button><button data-speed="1.5" class="on">1.5×</button><button data-speed="2">2.0×</button><button data-sound="1">SOUND OFF</button><button data-auto="1">AUTO SCROLL ON</button><button data-live="1">GO LIVE</button></div>';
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

    roots.forEach((original, index) => {
      const r = original.getBoundingClientRect();
      original.setAttribute("data-leo-swarm-hidden", "1");

      const clone = original.cloneNode(true);
      clone.removeAttribute("data-swarm-root");
      clone.removeAttribute("data-leo-swarm-hidden");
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
        el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="' + colors[i % colors.length] + '" stroke="#080808" stroke-width="1.5" stroke-linejoin="round"/></svg>';
        el.style.opacity = "1";
        el.dataset.agent = "AGENT-" + String(i+1).padStart(2,"0");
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
    const desired = Math.min(st.maxAgentCount, Math.max(scrollDriven, requestedCount));
    while (st.agents.length < desired) {
      const i = st.agents.length;
      const el = document.createElement("div");
      const color = colors[i % colors.length];
      el.className = "leo-swarm-cursor";
      el.style.setProperty("--cursor-color", color);
      el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="' + color + '" stroke="#080808" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      el.dataset.agent = "AGENT-" + String(i+1).padStart(2,"0");
      el.style.opacity = "1";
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
    const startScrollY = window.scrollY;
    const distance = Math.hypot(x - sx, y - sy);
    const duration = clamp(distance / (st.speed * 2.45), 180, 620);
    a.el.style.opacity = "1";
    const start = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        if (!st.running) return resolve();
        const p = clamp((now - start) / duration, 0, 1);
        const ease = p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
        const scrollShift = window.scrollY - startScrollY;
        a.x = sx + (x - sx) * ease;
        // Keep the cursor attached to the document target while the visitor scrolls.
        a.y = sy + (y - sy) * ease - scrollShift;
        a.el.style.transform = "translate3d(" + a.x + "px," + a.y + "px,0)";
        if (p < 1) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
  }

  function startContinuousAutoScroll(st) {
    if (st.autoScrollRaf) cancelAnimationFrame(st.autoScrollRaf);
    if (st.scrollAbort) st.scrollAbort.abort();
    st.scrollAbort = new AbortController();
    st.autoScrollLast = 0;
    st.manualScrollUntil = 0;
    st.lastScrollY = window.scrollY;
    const signal = st.scrollAbort.signal;
    const resumeDelay = 1700;
    const updateAutoLabel = () => {
      const button = st.hud && st.hud.querySelector("[data-auto]");
      if (!button) return;
      button.textContent = st.auto
        ? (performance.now() < st.manualScrollUntil ? "AUTO SCROLL PAUSED (MANUAL)" : "AUTO SCROLL ON")
        : "AUTO SCROLL OFF";
      button.classList.toggle("on", st.auto);
    };
    const pauseForManualInput = () => {
      if (!st.auto || st.live) return;
      st.manualScrollUntil = performance.now() + resumeDelay;
      updateAutoLabel();
    };
    window.addEventListener("wheel", pauseForManualInput, {passive:true,signal});
    window.addEventListener("touchmove", pauseForManualInput, {passive:true,signal});
    window.addEventListener("keydown", event => {
      if (["ArrowUp","ArrowDown","PageUp","PageDown","Home","End"," "].includes(event.key)) pauseForManualInput();
    }, {signal});
    const scrollbarPointer = event => {
      if (event.clientX >= innerWidth - 18 || event.clientY >= innerHeight - 18) pauseForManualInput();
    };
    window.addEventListener("pointerdown", scrollbarPointer, {passive:true,signal});
    window.addEventListener("mousedown", scrollbarPointer, {passive:true,signal});
    const tick = now => {
      if (!st.running) { st.autoScrollRaf = 0; return; }
      const manuallyPaused = now < (st.manualScrollUntil || 0);
      if (st.auto && !st.live && !manuallyPaused) {
        const last = st.autoScrollLast || now;
        const delta = Math.min(48, now - last);
        const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        if (window.scrollY < max - 1) {
          const nextY = Math.min(max, window.scrollY + 34 * delta / 1000);
          st.lastAutoScrollTarget = nextY;
          window.scrollTo(0, nextY);
        }
      }
      if (st.auto && !st.live && manuallyPaused && now + 80 >= st.manualScrollUntil) updateAutoLabel();
      st.autoScrollLast = now;
      st.autoScrollRaf = requestAnimationFrame(tick);
    };
    st.autoScrollRaf = requestAnimationFrame(tick);
  }

  function scrollToTask(st, task) {
    if (!st.auto) return Promise.resolve();
    // The camera scrolls independently at a constant speed; this waiter only
    // allows the queue to reach the next visible task.
    return new Promise(resolve => {
      const check = () => {
        if (!st.running || !st.auto) return resolve();
        const rect = task && task.getBoundingClientRect ? task.getBoundingClientRect() : null;
        if (!rect || (rect.bottom > 0 && rect.top < innerHeight * .9)) return resolve();
        requestAnimationFrame(check);
      };
      requestAnimationFrame(check);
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

  async function traceComponentOutline(st, agentIndex, left, top, width, height, color) {
    const box = document.createElement("div");
    box.className = "leo-swarm-ghost";
    box.style.setProperty("--cursor-color", color);
    Object.assign(box.style, {
      left:left+"px", top:top+"px", width:width+"px", height:height+"px",
      border:"1px solid transparent", background:"transparent",
      boxShadow:"none", opacity:"1"
    });
    st.agentLayer.appendChild(box);

    const edge = document.createElement("div");
    Object.assign(edge.style, {
      position:"absolute", left:"0", top:"0", width:"0", height:"0",
      borderTop:"1px solid "+color, borderRight:"1px solid "+color,
      borderBottom:"1px solid "+color, borderLeft:"1px solid "+color,
      boxShadow:"0 0 8px "+color+"88", pointerEvents:"none"
    });
    box.appendChild(edge);

    const inset = 2;
    const points = [
      [left-inset, top-inset],
      [left+width-inset, top-inset],
      [left+width-inset, top+height-inset],
      [left-inset, top+height-inset],
      [left-inset, top-inset]
    ];
    const duration = 190 / st.speed;
    for (let i=0; i<points.length; i++) {
      const [x,y] = points[i];
      if (i === 1) edge.style.width = width+"px";
      if (i === 2) edge.style.height = height+"px";
      if (i === 3) edge.style.width = "0px";
      if (i === 4) edge.style.height = "0px";
      await move(st, agentIndex, x, y);
      if (!st.running) break;
      await wait(duration);
    }
    return box;
  }

  async function typeLayer(st, task, x, y, width, height, color) {
    // Every cursor keeps typing independently; copy activity never pauses it.
    return performTypeLayer(st, task, x, y, width, height, color);
  }

  async function performTypeLayer(st, task, x, y, width, height, color) {
    const text = (task.el.innerText || task.el.textContent || "").trim().replace(/\s+/g, " ");
    if (!text || text.length > 420) return;
    const cs = getComputedStyle(task.el);
    const typing = document.createElement("div");
    typing.className = "leo-swarm-typing";
    typing.style.setProperty("--cursor-color", color);
    Object.assign(typing.style, {
      left:x+"px", top:y+"px", width:Math.max(50, Math.min(width, innerWidth-x))+"px",
      maxHeight:Math.max(24,height)+"px", color:cs.color, font:cs.font,
      lineHeight:cs.lineHeight, letterSpacing:cs.letterSpacing
    });
    st.agentLayer.appendChild(typing);
    const stride = Math.max(1, Math.ceil(text.length / 48));
    for (let i = stride; i <= text.length && st.running; i += stride) {
      // Keep typing visible and active even while other cursors are copying.
      typing.style.visibility = "visible";
      typing.textContent = text.slice(0, i);
      await wait(6 / st.speed);
    }
    typing.textContent = text;
    await wait(25 / st.speed);
    typing.remove();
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
    const rect = panel.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const agent = st.agents[agentIndex % st.agents.length];
    const startW = Math.min(300, Math.max(190, rect.width * .58));
    const startH = Math.min(190, Math.max(120, rect.height * .32));
    const startX = clamp(agent.x + 14, 6, Math.max(6, innerWidth - startW - 6));
    const startY = clamp(agent.y + 14, 6, Math.max(6, innerHeight - startH - 6));
    const pasted = panel.cloneNode(true);
    pasted.removeAttribute("id");
    pasted.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    pasted.querySelectorAll("[data-swarm-item]").forEach(node => node.removeAttribute("data-swarm-item"));
    pasted.querySelectorAll("video,audio,iframe").forEach(node => { node.pause?.(); node.remove(); });
    pasted.querySelectorAll("button,a,[tabindex]").forEach(node => {
      node.removeAttribute("tabindex");
      node.setAttribute("aria-hidden", "true");
    });
    Object.assign(pasted.style, {
      position:"fixed", left:startX+"px", top:startY+"px",
      width:startW+"px", height:startH+"px", maxHeight:"none",
      margin:"0", boxSizing:"border-box", overflow:"hidden",
      zIndex:"2147482620", opacity:"0",
      transform:"scale(.96)", transformOrigin:"top left",
      pointerEvents:"none",
      transition:"left 620ms cubic-bezier(.2,.8,.2,1),top 620ms cubic-bezier(.2,.8,.2,1),width 620ms cubic-bezier(.2,.8,.2,1),height 620ms cubic-bezier(.2,.8,.2,1),opacity 180ms ease,transform 620ms ease"
    });
    st.agentLayer.appendChild(pasted);
    status(st, "Cursor menyalin tampilan komponen beserta isi aslinya, memindahkan salinan, lalu menyesuaikannya dengan ukuran dan posisi target.");
    await move(st, agentIndex, startX, startY);
    pasted.style.opacity = "1";
    await wait(70);
    pasted.style.left = rect.left+"px";
    pasted.style.top = rect.top+"px";
    pasted.style.width = rect.width+"px";
    pasted.style.height = rect.height+"px";
    pasted.style.transform = "scale(1)";
    await move(st, agentIndex, clamp(rect.right,8,innerWidth-8), clamp(rect.bottom,8,innerHeight-8));
    await wait(650/st.speed);
    pasted.style.opacity = "0";
    await wait(180);
    pasted.remove();
  }

  async function copyDocumentationImage(st, task, agentIndex) {
    const img = task.el;
    const src = img.currentSrc || img.src || img.getAttribute("src");
    if (!src) return false;

    const rect = img.getBoundingClientRect();
    if (rect.width < 3 || rect.height < 3) return false;

    const agent = st.agents[agentIndex % st.agents.length];
    const startX = clamp(agent.x + 12, 4, Math.max(4, innerWidth - 52));
    const startY = clamp(agent.y + 12, 4, Math.max(4, innerHeight - 40));
    const copy = document.createElement("img");
    copy.className = "leo-swarm-image-copy";
    copy.alt = img.alt || "Project documentation image";
    copy.src = src;
    Object.assign(copy.style, {
      left:startX+"px", top:startY+"px", width:"46px", height:"34px",
      opacity:"0", transition:"none"
    });
    st.agentLayer.appendChild(copy);

    status(st, "AI Agent "+(agentIndex+1)+" menyalin foto asli dari index: "+(img.getAttribute("src") || src));
    await move(st, agentIndex, startX, startY);
    copy.style.opacity = "1";

    try {
      if (copy.decode) await copy.decode();
      else if (!copy.complete) await new Promise(resolve => {
        copy.onload = resolve;
        copy.onerror = resolve;
      });
    } catch (_) {
      // Keep the original index path; the portfolio image itself will expose
      // a missing-file issue rather than silently substituting another photo.
    }

    const target = img.getBoundingClientRect();
    const width = Math.max(24, target.width);
    const height = Math.max(24, target.height);
    await move(st, agentIndex, target.left + Math.min(26, width * .25), target.top + Math.min(20, height * .25));
    copy.style.transition = "left "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),top "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),width "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),height "+(560/st.speed)+"ms cubic-bezier(.2,.8,.2,1),opacity .18s ease";
    copy.style.left = target.left+"px";
    copy.style.top = target.top+"px";
    copy.style.width = width+"px";
    copy.style.height = height+"px";
    await wait(590/st.speed);

    // Reveal the actual cloned <img> element, retaining the exact src/alt
    // authored in index.html; the moving copy is only the build animation.
    img.classList.add("swarm-built");
    copy.style.opacity = "0";
    await wait(150);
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

  function isSwarmTextTarget(el) {
    return !!(el && el.matches &&
      el.matches(".section-heading,h1,h2,h3,h4,p,li,small,strong,span,a,button,label,figcaption,.tagline,.logo,.card-number,.closing-label,.closing-role,.notes-kicker"));
  }

  function swarmTextScope(el) {
    if (!el || !el.closest) return null;
    // Keep every copy lineage inside its own visible column/card. Text in a
    // boxed area is copied from the preceding completed text in that same box.
    return el.closest(".fiber-ftth,.fiber-importance,.fiber-fieldwork,.engineering-card,.skill-item,.card-detail,.card,.timeline-item,.about-content,.hero-content,.project-work-notes,.project-box,.documentation-gallery,.documentation-category,.network-image-grid,.instagram-profile,.contact-buttons .btn,.section-heading");
  }

  function previousBuiltTextInScope(st, target) {
    const scope = swarmTextScope(target);
    if (!scope) return null;
    const candidates = Array.from(scope.querySelectorAll("*")).filter(node =>
      node !== target &&
      isSwarmTextTarget(node) &&
      node.classList.contains("swarm-built") &&
      (node.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)
    );
    return candidates[candidates.length - 1] || null;
  }

  function gridCardScope(el) {
    return el && el.closest ? el.closest(".skill-item,.toolkit-item,.card,.engineering-card,.timeline-item,.project-box,.documentation-category,.fiber-importance,.fiber-ftth,.fiber-fieldwork,.card-detail") : null;
  }

  function sameVisualRow(a, b) {
    if (!a || !b) return false;
    const ar = a.getBoundingClientRect();
    const br = b.getBoundingClientRect();
    return Math.abs(ar.top - br.top) <= Math.max(18, Math.min(ar.height, br.height) * 0.22);
  }

  function previousGridCardInRow(target) {
    const card = gridCardScope(target);
    if (!card || !card.parentElement) return null;
    const siblings = Array.from(card.parentElement.children).filter(node => gridCardScope(node) === node);
    const index = siblings.indexOf(card);
    if (index <= 0) return null;
    const previous = siblings[index - 1];
    return sameVisualRow(previous, card) ? previous : null;
  }

  function previousTextSiblingInCard(target) {
    const card = gridCardScope(target);
    if (!card) return null;
    const nodes = Array.from(card.querySelectorAll("h3,h4,p,small,strong,span,li"));
    const index = nodes.indexOf(target);
    for (let i = index - 1; i >= 0; i--) {
      if (nodes[i].classList.contains("swarm-built")) return nodes[i];
    }
    return null;
  }

  function previousBuiltComponentInColumn(target) {
    const parent = target && target.parentElement;
    if (!parent) return null;
    const siblings = Array.from(parent.children);
    const index = siblings.indexOf(target);
    for (let i = index - 1; i >= 0; i--) {
      const candidate = siblings[i];
      if (candidate.hasAttribute("data-swarm-item") &&
          !isSwarmTextTarget(candidate) &&
          !candidate.matches("img") &&
          candidate.classList.contains("swarm-built")) return candidate;
    }
    return null;
  }

  async function replicateLayoutFromPrevious(st, target, agentIndex) {
    // Copy workers and typing workers all run independently without a shared lock.
    return performLayoutCopy(st, target, agentIndex);
  }

  async function performLayoutCopy(st, target, agentIndex) {
    if (!target || !st.agents[agentIndex]) return;
    let source = null;
    let label = "COMPONENT";
    const isAboutParagraph = target.matches(".about-content p");

    if (isAboutParagraph) {
      // About paragraph 1 is typed from scratch. Paragraph 2 copies
      // paragraph 1; paragraph 3 copies paragraph 2.
      const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
      const paragraphIndex = paragraphs.indexOf(target);
      if (paragraphIndex <= 0 || !paragraphs[paragraphIndex - 1]?.classList.contains("swarm-built")) return;
      source = paragraphs[paragraphIndex - 1];
      label = paragraphIndex === 1 ? "ABOUT PARAGRAPH 1" : "ABOUT PARAGRAPH 2";
    } else if (target.closest && target.closest(".about-content")) {
      // Other text in About (name, headings, etc.) gets its own typing cursor.
      // It must not trigger copy/paste from neighboring text.
      return;
    } else if (isSwarmTextTarget(target)) {
      // Other sections copy only from an already-built text node in the
      // nearest component/column. No cross-section or global text hand-off.
      source = previousBuiltTextInScope(st, target);
      if (!source) return;
      label = "LOCAL COMPONENT TEXT";
    } else {
      // Structural components copy from the preceding completed component
      // in their own column, so each column develops its own copy lineage.
      const horizontalSource = previousGridCardInRow(target);
      source = horizontalSource || previousBuiltComponentInColumn(target);
      if (!source || (horizontalSource && !source.classList.contains("swarm-built"))) return;
      label = horizontalSource ? "COMPLETE LEFT COLUMN" : (target.getAttribute("data-swarm-item") || "LOCAL COMPONENT");
    }

    if (!source || !source.classList.contains("swarm-built")) return;
    const from = source.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    if (from.width < 3 || from.height < 3 || to.width < 3 || to.height < 3) return;

    // Copying is delegated to a different worker. Never borrow the cursor
    // assigned to the target/lead task.
    const copyAgentIndex = (agentIndex + 1) % st.agents.length;
    const agent = st.agents[copyAgentIndex];
    const sourceX = from.left;
    const sourceY = from.top;
    const targetX = to.left;
    const targetY = to.top;
    // A drag-and-drop copy is a translucent clone of the real source object.
    // Keep its contents visible at ~50% opacity and give the whole object a
    // fine outline, just like a file being dragged in a desktop interface.
    const copy = source.cloneNode(true);
    copy.className = "leo-swarm-drag-copy";
    copy.style.setProperty("--cursor-color", agent.color);
    copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
    copy.removeAttribute("id");
    copy.querySelectorAll("[data-swarm-item]").forEach(node => node.removeAttribute("data-swarm-item"));
    copy.querySelectorAll("video,audio,iframe").forEach(node => {
      if (node.pause) node.pause();
      node.remove();
    });
    copy.querySelectorAll("button,a,[tabindex]").forEach(node => {
      node.removeAttribute("tabindex");
      node.setAttribute("aria-hidden","true");
    });
    const computed = getComputedStyle(source);
    Object.assign(copy.style, {
      position:"fixed", left:sourceX+"px", top:sourceY+"px",
      width:from.width+"px", height:from.height+"px",
      minWidth:"0", maxWidth:"none", minHeight:"0", maxHeight:"none",
      margin:"0", boxSizing:"border-box", overflow:"hidden",
      padding:computed.padding, color:computed.color,
      font:computed.font, lineHeight:computed.lineHeight,
      letterSpacing:computed.letterSpacing, textAlign:computed.textAlign,
      zIndex:"2147482620", opacity:"1", pointerEvents:"none",
      outline:"1px solid "+agent.color,
      outlineOffset:"2px", borderRadius:computed.borderRadius,
      boxShadow:"0 0 7px "+agent.color+"44",
      transform:"none", transformOrigin:"top left",
      transition:"left "+(820/st.speed)+"ms cubic-bezier(.22,1,.36,1),top "+(820/st.speed)+"ms cubic-bezier(.22,1,.36,1),width "+(820/st.speed)+"ms cubic-bezier(.22,1,.36,1),height "+(820/st.speed)+"ms cubic-bezier(.22,1,.36,1),opacity .28s ease"
    });
    copy.setAttribute("aria-hidden","true");
    st.agentLayer.appendChild(copy);

    status(st, isAboutParagraph
      ? "Cursor menahan seluruh teks paragraf sebelumnya, lalu memindahkannya tepat ke posisi paragraf berikutnya."
      : "Cursor menyalin layout " + label + " dengan titik awal dan titik tujuan yang sejajar.");
    await move(st, copyAgentIndex, sourceX, sourceY);
    await wait(65/st.speed);

    copy.style.left = targetX+"px";
    copy.style.top = targetY+"px";
    copy.style.width = to.width+"px";
    copy.style.height = to.height+"px";

    // The copied panel itself must finish its full CSS transition before
    // this handoff resolves. Descendant typing is held until this promise
    // completes, so no text cursor can start while the panel is still moving.
    const dx = targetX - sourceX;
    const dy = targetY - sourceY;
    const distance = Math.hypot(dx, dy);
    const travel = Math.min(1, 120 / Math.max(1, distance));
    const cursorTargetX = sourceX + dx * travel;
    const cursorTargetY = sourceY + dy * travel;
    await Promise.all([
      move(st, copyAgentIndex, cursorTargetX, cursorTargetY),
      wait(850 / st.speed)
    ]);
    // Let the clone visibly settle at the exact destination before fading it.
    await wait(120 / st.speed);
    copy.style.opacity = "0";
    await wait(210);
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

    const isAboutParagraph = el.matches && el.matches(".about-content p");
    // Keep one dedicated typing cursor for the About paragraph sequence.
    // Paragraph 1 is typed from scratch; paragraphs 2 and 3 copy only it.
    if (isAboutParagraph) {
      if (Number.isInteger(st.aboutCursorIndex)) agentIndex = st.aboutCursorIndex;
      else st.aboutCursorIndex = agentIndex;
    }
    const a = st.agents[agentIndex];
    const isTextTarget = isSwarmTextTarget(el);
    // Draw a temporary guide line around the target without exposing the component. This prevents the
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
    const aboutParagraphs = isAboutParagraph
      ? Array.from(st.stage.querySelectorAll(".about-content p")) : [];
    const aboutParagraphIndex = isAboutParagraph ? aboutParagraphs.indexOf(el) : -1;
    const skipAboutOutline = isAboutParagraph && aboutParagraphIndex > 0;

    // A parent column is directed only once. After its frame is drawn, the
    // real column becomes visible and child cursors work inside it directly.
    // Descendant tasks never draw another outline over the same column.
    let ancestor = el.parentElement;
    let insideDirectedColumn = false;
    while (ancestor && ancestor !== st.stage) {
      if (ancestor.matches && ancestor.matches("[data-swarm-item].swarm-directed")) {
        insideDirectedColumn = true;
        break;
      }
      ancestor = ancestor.parentElement;
    }
    const skipNestedOutline = insideDirectedColumn;

    // Border tracing is reserved for actual text/sentences only. Structural
    // cards, columns, images and other visual components are never framed.
    const shouldDrawOutline = isTextTarget && !skipAboutOutline && !skipNestedOutline;

    await move(st, agentIndex, x, y);
    if (!st.running) return;
    if (shouldDrawOutline) {
      // Match the browser's native focus/selection treatment: apply a real
      // CSS outline to the text element itself instead of drawing a frame
      // with a cursor or creating a separate overlay box.
      el.style.setProperty("--swarm-focus-color", a.color);
      el.classList.add("swarm-focus-outline");
      await wait(45 / st.speed);
    } else {
      // About paragraphs 2 and 3 follow immediately after the previous
      // paragraph, with only a tiny pause; cursor movement stays eased.
      await wait(isAboutParagraph ? 18 / st.speed : 45 / st.speed);
    }

    if (!st.running) return;

    // Reveal structural columns immediately after their one-time outline.
    // Their child elements remain independently hidden and are built by
    // other cursors inside the now-visible, solid column.
    const isStructural = !el.matches ||
      !el.matches("img,h1,h2,h3,h4,p,li,small,strong,span,a,button,label,figcaption,.tagline,.logo,.card-number,.closing-label,.closing-role,.notes-kicker");
    // Build a left-hand card completely before its horizontal peers are allowed
    // to receive a whole-card drag copy. A card on the next visual row starts fresh.
    if (isStructural && el.matches && gridCardScope(el) === el) {
      // Lock the destination card for the entire drag-and-copy handoff.
      // No heading/body cursor may start typing in this card until the
      // previous card has finished moving into place.
      st.copyingGridCards ||= new WeakSet();
      st.copyingGridCards.add(el);
      try {
        await replicateLayoutFromPrevious(st, el, agentIndex);
      } finally {
        st.copyingGridCards.delete(el);
      }
    } else if (isTextTarget || (isStructural && el.hasAttribute("data-swarm-item") && !el.matches("img"))) {
      await replicateLayoutFromPrevious(st, el, agentIndex);
    }

    if (isStructural) {
      el.classList.add("swarm-built");
    }

    if (el.matches && el.matches("img")) {
      const target = el.getBoundingClientRect();
      await move(st, agentIndex,
        clamp(target.left + target.width * .5, 8, innerWidth - 8),
        clamp(target.top + target.height * .5, 8, innerHeight - 8));
      await wait(120 / st.speed);
      el.classList.add("swarm-built");
      st.done++;
      const bar = st.hud.querySelector(".swarm-bar i");
      if (bar) bar.style.width = (st.done / st.total * 100) + "%";
      status(st, "AI Agent " + (agentIndex + 1) + " menyelesaikan garis pengarahan dan menampilkan foto asli pada posisi target.");
      // Automatic portrait theme-switch tutorial is temporarily disabled.
      a.el.style.transition = "opacity .24s ease";
      a.el.style.opacity = "0";
      if (st.sound) beep(st);
      await wait(150);
      return;
    }

    // Type only on actual text-bearing elements. Their own bounding box
    // determines the typing area, so nested text gets its own correctly
    // sized cursor pass after its parent column has been framed.
    const isText = isTextTarget;
    if (isText) {
      // Reveal the actual text while it is being typed so its outline hugs
      // the paragraph/line box exactly like a focused element.
      el.classList.add("swarm-built");
      await typeLayer(st, task, rect.left, rect.top, rect.width, rect.height, a.color);
      el.classList.remove("swarm-focus-outline");
      el.style.removeProperty("--swarm-focus-color");
    }

    el.classList.add("swarm-built");
    st.done++;
    // Keep the same cursor visible between About paragraphs so its downward
    // travel is continuous instead of appearing as a new worker each time.
    if (!isAboutParagraph) {
      a.el.style.transition = "opacity .24s ease";
      a.el.style.opacity = "0";
    }
    const bar = st.hud.querySelector(".swarm-bar i");
    if (bar) bar.style.width = (st.done / st.total * 100) + "%";
    status(st, "AI Agent " + (agentIndex + 1) + " menyelesaikan komponen " + Math.round(st.done / st.total * 100) + "%");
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
    startContinuousAutoScroll(st);
    st.total = st.tasks.length;
    if (!st.total) {
      document.body.classList.remove("leo-swarm-running");
      document.querySelectorAll("[data-leo-swarm-hidden]").forEach(el => el.removeAttribute("data-leo-swarm-hidden"));
      if (st.stage) { st.stage.remove(); st.stage = null; }
      status(st, "PORTFOLIO ONLINE · AI AGENTS MENJELAJAHI HALAMAN.");
      startLiveAgents(st);
      return;
    }
    status(st, st.agents.length + " AI Agent membangun portfolio · 1.5× SPEED · AUTO SCROLL DOWN.");
    await wait(220);

    // Mobile and desktop use separate swarm layouts. Work is grouped only
    // by the current viewport so no cursor is sent to an off-screen target
    // and clamped to the bottom edge.
    const pending = st.tasks.slice();
    while (pending.length && st.running) {
      const first = pending[0];
      await scrollToTask(st, first.el);
      if (!st.running) break;
      growSwarm(st);

      const topLimit = Math.max(18, innerHeight * 0.08);
      const bottomLimit = innerHeight * (st.mobile ? 0.82 : 0.88);
      const firstDocTop = first.el.getBoundingClientRect().top + window.scrollY;
      const batch = [];
      // Keep several rounds of work in the shared queue so fast agents can
      // claim another component immediately instead of stopping after one item.
      const queueCapacity = st.maxAgentCount;
      for (let i = 0; i < pending.length && batch.length < queueCapacity;) {
        const task = pending[i];
        if (task.el.classList.contains("swarm-built")) { pending.splice(i, 1); continue; }

        // About paragraphs are built in order. The same cursor continues
        // downward and types each next paragraph after the previous one ends.
        if (task.el.matches && task.el.matches(".about-content p")) {
          const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
          const paragraphIndex = paragraphs.indexOf(task.el);
          if (paragraphIndex > 0 && !paragraphs[paragraphIndex - 1].classList.contains("swarm-built")) {
            i++;
            continue;
          }
        }

        // Hold every descendant of a destination card until its full
        // horizontal drag-copy has completed. This prevents premature typing.
        const containingGridCard = gridCardScope(task.el);
        if (containingGridCard && st.copyingGridCards && st.copyingGridCards.has(containingGridCard)) {
          i++;
          continue;
        }
        // A boxed grid is constructed from left to right. The next card in
        // the same visual row waits until the complete previous card is finished.
        const gridCard = gridCardScope(task.el);
        if (gridCard && gridCard === task.el) {
          const previousCard = previousGridCardInRow(task.el);
          if (previousCard && !previousCard.classList.contains("swarm-built")) { i++; continue; }
        }
        // Inside each box, the gold heading is completed before its white
        // explanatory text. This keeps the title/body sequence deterministic.
        if (gridCard && task.el.matches && task.el.matches("h3,h4,p,small,strong,span,li")) {
          const previousText = previousTextSiblingInCard(task.el);
          if (previousText && !previousText.classList.contains("swarm-built")) { i++; continue; }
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
        const task = pending.shift();
        await scrollToTask(st, task.el);
        if (!st.running) break;
        await build(st, task, 0);
        continue;
      }
      // Keep only agents with an actual task. Surplus cursors fade away over
      // one second; the next batch grows a fresh worker pool for its own tasks.
      const workerTarget = Math.min(st.maxAgentCount, batch.length);
      await retireIdleAgents(st, workerTarget);
      growSwarm(st, workerTarget);
      const workers = Math.min(st.agents.length, batch.length);
      const isTextTask = task => isSwarmTextTarget(task.el);
      const isGridCardTask = task => {
        const card = gridCardScope(task.el);
        return !!card && card === task.el;
      };

      // Dynamic worker pool: every cursor claims a real component, and as soon
      // as it finishes it immediately takes the next available component.
      // This prevents fast cursors from standing idle while slower tasks finish.
      let nextBatchTask = 0;
      const workerCount = Math.min(workers, batch.length);
      await Promise.all(Array.from({length:workerCount}, async (_, workerIndex) => {
        while (st.running) {
          const taskIndex = nextBatchTask++;
          if (taskIndex >= batch.length) break;
          await build(st, batch[taskIndex], workerIndex);
        }
      }));
    }

    if (!st.running) return;
    document.body.classList.remove("leo-swarm-running");
    document.querySelectorAll("[data-leo-swarm-hidden]").forEach(el => el.removeAttribute("data-leo-swarm-hidden"));
    if (st.stage) { st.stage.remove(); st.stage = null; }
    status(st, "PORTFOLIO ONLINE · AI AGENTS MELANJUTKAN EKSPLORASI VISUAL.");
    if (st.finish) st.finish.remove();
    if (st.autoScrollRaf) { cancelAnimationFrame(st.autoScrollRaf); st.autoScrollRaf = 0; }
    startLiveAgents(st);
  }


  async function retireIdleAgents(st, keepCount) {
    if (st.agents.length <= keepCount) return;
    const retiring = st.agents.splice(keepCount);
    retiring.forEach(agent => {
      if (agent.currentTarget) agent.currentTarget.classList.remove("leo-agent-target");
      agent.el.style.transition = "opacity 1s ease, transform 1s ease";
      agent.el.style.opacity = "0";
      agent.el.style.transform += " scale(.72)";
    });
    await wait(1000);
    retiring.forEach(agent => agent.el.remove());
  }

  function startLiveAgents(st) {
    st.live = true;
    const minimum = st.mobile ? 7 : 16;
    while (st.agents.length < minimum) {
      const i = st.agents.length, color = colors[i % colors.length];
      const el = document.createElement("div");
      el.className = "leo-swarm-cursor";
      el.style.setProperty("--cursor-color", color);
      el.dataset.agent = "AGENT-" + String(i + 1).padStart(2, "0");
      el.innerHTML = '<svg viewBox="0 0 24 32"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="' + color + '" stroke="#080808" stroke-width="1.5" stroke-linejoin="round"/></svg>';
      el.style.opacity = "1";
      st.agentLayer.appendChild(el);
      st.agents.push({el, x:innerWidth*(.1+Math.random()*.8), y:innerHeight*(.1+Math.random()*.8), tx:innerWidth*(.1+Math.random()*.8), ty:innerHeight*(.1+Math.random()*.8), color, pause:i*7, pace:.018+Math.random()*.012});
    }
    const visibleTargets = selector => Array.from(document.querySelectorAll(selector))
      .filter(el => !el.closest("#leo-swarm-hud,#leo-swarm-agents") && el.getClientRects().length &&
        getComputedStyle(el).visibility !== "hidden" && el.getBoundingClientRect().width > 45 &&
        el.getBoundingClientRect().height > 18);
    const pickTarget = (a, i) => {
      const targets = visibleTargets("a,button,.card,.skill-item,.timeline-item,.documentation-category,.project-box,.hero-photo,.about-photo,h1,h2,h3");
      if (a.currentTarget) a.currentTarget.classList.remove("leo-agent-target");
      if (targets.length) {
        const el = targets[(i*11+Math.floor(Math.random()*targets.length))%targets.length], r=el.getBoundingClientRect();
        a.currentTarget=el;
        el.classList.add("leo-agent-target");
        a.tx=clamp(r.left+r.width*(.18+Math.random()*.64),14,innerWidth-20);
        a.ty=clamp(r.top+r.height*(.2+Math.random()*.6),14,innerHeight-24);
      } else { a.currentTarget=null; a.tx=innerWidth*(.08+Math.random()*.84); a.ty=innerHeight*(.12+Math.random()*.76); }
      a.pause=6+Math.random()*14;
    };
    const travelCursor = (agent, x, y) => {
      agent.tx = clamp(x, 8, innerWidth - 12);
      agent.ty = clamp(y, 8, innerHeight - 12);
      agent.pause = 0;
      agent.teamBusyUntil = performance.now() + 1700;
    };
    const liveTeamCycle = async () => {
      if (!st.live || !st.agentLayer?.isConnected) return;
      const sources = visibleTargets(".card,.skill-item,.timeline-item,.documentation-category,.project-box,.engineering-card,.hero-content,.about-content");
      const texts = visibleTargets("h1,h2,h3,h4,p,.tagline,.hero-description");
      if (sources.length > 1) {
        const source = sources[Math.floor(Math.random()*sources.length)];
        let target = sources[(sources.indexOf(source)+1+Math.floor(Math.random()*(sources.length-1)))%sources.length];
        const from = source.getBoundingClientRect(), to = target.getBoundingClientRect();
        const count = st.agents.length;
        const base = (st.liveCycleIndex || 0) % count;
        const a = st.agents[base], b = st.agents[(base + 1) % count], c = st.agents[(base + 2) % count];
        st.liveCycleIndex = (base + 3) % count;
        // Agent 01 selects and copies the source; Agent 02 receives the object;
        // Agent 03 types/checks the destination after the hand-off.
        travelCursor(a, from.left+Math.min(24,from.width*.2), from.top+Math.min(22,from.height*.25));
        travelCursor(b, to.left+Math.min(24,to.width*.2), to.top+Math.min(22,to.height*.25));
        const outline = document.createElement("div");
        outline.className = "leo-swarm-live-selection";
        Object.assign(outline.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
        st.agentLayer.appendChild(outline);
        const copy = source.cloneNode(true);
        copy.removeAttribute("id");
        copy.querySelectorAll("[id]").forEach(node=>node.removeAttribute("id"));
        copy.querySelectorAll("video,audio,iframe,button,a").forEach(node=>node.remove());
        copy.querySelectorAll("[data-swarm-item]").forEach(node=>node.removeAttribute("data-swarm-item"));
        copy.className = "leo-swarm-live-object";
        Object.assign(copy.style,{left:from.left+"px",top:from.top+"px",width:from.width+"px",height:from.height+"px"});
        st.agentLayer.appendChild(copy);
        if(st.hud) status(st,"AGENT-01 copies component · AGENT-02 menerima dan menempatkan salinan · AGENT-03 menyiapkan teks.");
        await wait(420/st.speed);
        if (!st.live) { outline.remove(); copy.remove(); return; }
        copy.style.left=to.left+"px";
        copy.style.top=to.top+"px";
        copy.style.width=to.width+"px";
        copy.style.height=to.height+"px";
        travelCursor(a, from.right-5, from.bottom-5);
        travelCursor(b, to.left+to.width*.5, to.top+to.height*.5);
        await wait(760/st.speed);
        outline.remove();
        copy.style.opacity="0";
        await wait(180);
        copy.remove();
        const textTarget = texts.find(el => el !== source && el !== target && !target.contains(el)) || texts[0];
        if (textTarget) {
          const r=textTarget.getBoundingClientRect(), worker=c;
          travelCursor(worker,r.left+Math.min(10,r.width*.12),r.top+r.height*.55);
          const text=(textTarget.innerText||textTarget.textContent||"").trim().replace(/\s+/g," ").slice(0,150);
          if(text){
            const typing=document.createElement("div");
            typing.className="leo-swarm-live-typing";
            Object.assign(typing.style,{left:r.left+"px",top:r.top+"px",width:Math.max(60,Math.min(r.width,innerWidth-r.left))+"px",color:getComputedStyle(textTarget).color,font:getComputedStyle(textTarget).font});
            st.agentLayer.appendChild(typing);
            for(let i=0;i<text.length&&st.live;i+=Math.max(1,Math.ceil(text.length/32))){
              typing.textContent=text.slice(0,i+Math.max(1,Math.ceil(text.length/32)));
              travelCursor(worker,r.left+Math.min(r.width-4,(i/text.length)*r.width),r.top+r.height*.6);
              await wait(18/st.speed);
            }
            typing.remove();
          }
          if(st.hud) status(st,"AGENT-03 mengetik dan memeriksa teks · tim menyiapkan salinan komponen berikutnya.");
        }
      }
      if (st.live) st.liveTimer = setTimeout(liveTeamCycle, 900);
    };
    st.agents.forEach((a,i)=>{ a.el.style.opacity=".94"; a.el.dataset.agent="AGENT-"+String(i+1).padStart(2,"0"); a.nextRetarget=performance.now()+300+Math.random()*900; pickTarget(a,i); });
    if(st.hud){ const controls=st.hud.querySelector(".swarm-controls"); if(controls) controls.innerHTML='<button data-live="1" class="on">AI AGENTS ONLINE</button><button data-speed="1.2">NORMAL</button><button data-speed="1.5" class="on">FAST</button><button data-speed="2">TURBO</button>'; status(st,minimum+" AI AGENTS ONLINE · tim melakukan copy, hand-off, typing, dan quality check."); }
    const frame=()=>{
      if(!st.live||!st.agentLayer||!st.agentLayer.isConnected)return;
      const now=performance.now();
      st.agents.forEach((a,i)=>{
        if(a.teamBusyUntil && now < a.teamBusyUntil) {
          const v=(a.pace||.025)*st.speed;
          a.x+=(a.tx-a.x)*v; a.y+=(a.ty-a.y)*v;
        } else {
          if(a.pause>0)a.pause--;
          const distance=Math.hypot(a.tx-a.x,a.ty-a.y);
          // Every cursor continuously receives fresh visible work; never leave
          // agents parked at the edge after a hand-off or a completed target.
          if(distance<11 || (a.nextRetarget && now>a.nextRetarget && distance<34)){
            pickTarget(a,i);
            a.nextRetarget=now+650+Math.random()*1150;
          }
          const v=(a.pace||.025)*st.speed;
          a.x+=(a.tx-a.x)*v; a.y+=(a.ty-a.y)*v;
        }
        a.el.style.transform="translate3d("+a.x+"px,"+a.y+"px,0)";
        a.el.style.opacity=".94";
      });
      st.liveRaf=requestAnimationFrame(frame);
    };
    cancelAnimationFrame(st.liveRaf);
    st.liveRaf=requestAnimationFrame(frame);
    st.liveCycleIndex = 0; st.liveTimer=setTimeout(liveTeamCycle,450);
  }

  function restore(st) {
    st.live = false;
    cancelAnimationFrame(st.liveRaf);
    clearTimeout(st.liveTimer);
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
    if (st.hud) { st.hud.style.opacity = "0"; st.hud.style.pointerEvents = "none"; }
    if (st.finish) st.finish.remove();
  }

  window.LeoSwarmRebuild = {run};
})();