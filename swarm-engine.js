/* Leo Swarm Rebuild — portfolio-specific modular reconstruction */
(function () {
  "use strict";

  const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  // Slightly faster baseline so cursor work stays in sync with the 38 px/s auto-scroll.
  const motionSpeed = st => st.speed * 1.25;
  const colors = ["#d6b56d","#65b8ff","#b58aff","#66d6a3","#ff8290","#f2a65a","#8bd3dd","#e6a8d7","#a7d889","#f0d77a","#9da8ff","#ff9f9f"];
  // Agent 1 represents Leo: a distinct gold cursor with an L insignia.
  function cursorMarkup(index, color) {
    if (index === 0) return '<svg viewBox="0 0 32 38" aria-hidden="true"><path d="M3 2 L3 27 L10 21 L16 34 L21 31 L15 19 L27 18 Z" fill="'+color+'" stroke="#080808" stroke-width="1.6" stroke-linejoin="round"/><circle cx="24" cy="29" r="7" fill="#080808" stroke="'+color+'" stroke-width="1.5"/><text x="24" y="32" text-anchor="middle" font-family="Arial" font-size="8" font-weight="700" fill="'+color+'">L</text></svg>';
    return '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M2 2 L2 25 L8 19 L13 30 L17 28 L12 17 L21 17 Z" fill="'+color+'" stroke="#080808" stroke-width="1.5" stroke-linejoin="round"/></svg>';
  }
  let active = null;

  function run() {
    if (active && active.running) return active.promise;
    const st = active = {
      running:true, speed:1, auto:true, sound:false, agents:[], tasks:[], nextTaskAgent:0, replicaPanels:new Map(),
      scrollStyleBackup:null,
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
      "#leo-swarm-stage [data-swarm-item].swarm-focus-outline{outline:1px solid var(--swarm-focus-color,#d6b56d)!important;outline-offset:3px!important;border-radius:2px;transition:outline-color .12s ease,outline-offset .12s ease!important;}",
      "body.leo-swarm-running>[data-swarm-root]{visibility:hidden!important}",
      "#leo-swarm-agents{position:fixed;inset:0;z-index:2147482500;pointer-events:none;overflow:hidden}",
      ".leo-swarm-cursor{position:absolute;left:0;top:0;width:24px;height:32px;will-change:transform;filter:drop-shadow(0 0 5px var(--cursor-color)) drop-shadow(0 2px 4px #000);opacity:0}",
      ".leo-swarm-cursor svg{width:100%;height:100%;display:block;overflow:visible}",
      ".leo-swarm-cursor:before{content:'';position:absolute;left:-5px;top:-5px;width:30px;height:30px;border:1px solid var(--cursor-color);border-radius:50%;opacity:.34;pointer-events:none}",
      ".leo-swarm-tap{position:fixed;z-index:2147482635;width:12px;height:12px;border:2px solid var(--cursor-color);border-radius:50%;pointer-events:none;transform:translate(-50%,-50%) scale(.45);opacity:.9;box-shadow:0 0 9px var(--cursor-color);animation:leo-swarm-tap .42s ease-out forwards}",
      "@keyframes leo-swarm-tap{to{transform:translate(-50%,-50%) scale(2.8);opacity:0}}",
      ".leo-swarm-ghost{position:fixed;z-index:2147482600;border:1px solid var(--cursor-color);background:rgba(130,130,130,.18);box-shadow:0 0 0 1px #fff1,0 8px 30px #0008;pointer-events:none}",
      ".leo-swarm-image-copy{position:fixed;z-index:2147482610;display:block;object-fit:cover;pointer-events:none;border:1px solid #d6b56d;outline:1px solid #d6b56d88;outline-offset:1px;box-shadow:0 0 12px #d6b56d66,0 8px 22px #0009;border-radius:5px;background:#111;will-change:left,top,width,height,opacity}",
      ".leo-swarm-drag-copy{display:block!important;visibility:visible!important;opacity:.7!important;filter:none!important;outline:1px solid var(--cursor-color,#d6b56d)!important;outline-offset:1px!important;will-change:left,top,width,height,opacity;pointer-events:none!important;}",
      ".leo-swarm-drag-copy *{visibility:visible!important;}",
      ".leo-swarm-ghost:after{content:attr(data-size);position:absolute;right:0;top:-19px;padding:3px 5px;background:var(--cursor-color);color:#080808;font:700 9px Arial;white-space:nowrap}",
      ".leo-swarm-typing{position:fixed;z-index:2147482601;display:block;box-sizing:border-box;white-space:pre-wrap;overflow:hidden;overflow-wrap:anywhere;word-break:break-word;pointer-events:none;padding:0 2px;background:rgba(8,8,8,.94);border-left:1px solid var(--cursor-color);contain:layout paint}",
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
    hud.innerHTML = '<strong>LEO / SWARM REBUILD</strong><div id="leo-swarm-status">Menganalisis layout portfolio…</div><div class="swarm-bar"><i></i></div><div class="swarm-controls"><button data-speed="0.9">0.9×</button><button data-speed="1" class="on">1.0×</button><button data-speed="1.2">1.2×</button><button data-sound="1">SOUND OFF</button><button data-auto="1" class="on">SCROLL: AUTO</button><button data-live="1">GO LIVE</button></div>';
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
        b.textContent = st.auto ? "SCROLL: AUTO" : "SCROLL: MANUAL";
        b.classList.toggle("on", st.auto);
        status(st, st.auto ? "Mode scroll otomatis aktif · tim cursor tetap terkunci pada komponen masing-masing." : "Mode scroll manual aktif · tim cursor tetap terkunci dan mengikuti posisi komponen saat halaman digulir.");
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


      // Keep the first (hero) screen deliberately simple: one text-column task
      // and one portrait-frame task. Text and action controls remain child
      // fill targets, but the oversized hero layout wrapper is not a task.
      const moduleSelector = ".hero-content,.hero-text,.hero-photo-wrap,.hero-photo-frame,.hero .buttons,.about-content,.about-photo-frame,.card,.skill-item,.timeline-item,.engineering-card,.workflow-step,.toolkit-item,.documentation-category,.documentation-gallery,.project-work-notes,.project-box,.instagram-profile,.contact-buttons .btn";
      const detailSelector = "h1,h3,h4,p,small,strong,span,img,button,figcaption,.tagline,.gold-line,.hero-description,.card-number,.card-hint,.card-detail,.engineering-copy,.instagram-cover,.instagram-details";
      clone.querySelectorAll(moduleSelector).forEach(module => {
        if (module.matches(".hero-content")) {
          // Keep the hero workload compact: frame the portrait once, while
          // tagline, name, description and actions remain separate inner fill
          // targets so assistant cursors can still populate the same component.
          [module.querySelector(".hero-photo-frame")].filter(Boolean).forEach(part => {
            if (!part.hasAttribute("data-swarm-item")) part.setAttribute("data-swarm-item", "HERO PORTRAIT");
          });
          // The hero remains one framed visual component, but separate agents
          // still populate its internal content in parallel, without reframing
          // the parent: tagline, name, description and both action links.
          const heroText = module.querySelector(".hero-text");
          if (heroText) {
            [
              heroText.querySelector(".tagline"),
              heroText.querySelector("h1"),
              heroText.querySelector(".hero-description"),
              ...heroText.querySelectorAll(".buttons a")
            ].filter(Boolean).forEach(part => {
              if (!part.hasAttribute("data-swarm-item")) part.setAttribute("data-swarm-item", "HERO CONTENT");
            });
          }
          return;
        }
        module.querySelectorAll(detailSelector).forEach(part => {
          // These remain text-only child tasks inside their parent component.
          // They get their own typing cursor, never a second outline/copy.
          if (part.closest(".hero")) return;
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
        el.innerHTML = cursorMarkup(i, colors[i % colors.length]);
        st.agentLayer.appendChild(el);
        x = innerWidth * (0.08 + (i % 4) * 0.27);
        y = innerHeight * (0.18 + Math.floor(i / 4) * 0.25);
        el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      }
      st.agents.push({el, x, y, color:colors[i % colors.length]});
      // Keep unassigned agents hidden; move() reveals each cursor only when it receives work.
      el.style.opacity = "0";
    }
    if (handoff && handoff.overlay) {
      handoff.cursors.slice(st.agentCount).forEach(cursor => cursor.el.remove());
      handoff.overlay.classList.add("swarm-handoff");
      setTimeout(() => handoff.overlay.remove(), 520);
      delete window.__leoSwarmCursorPool;
    }
  }

  function growSwarm(st, requestedCount = 0) {
    // Scale the available swarm to the actual component workload, not page
    // scroll percentage. Each visible cursor is assigned to a real task role.
    const desired = Math.min(st.maxAgentCount, Math.max(st.agentCount, requestedCount));
    while (st.agents.length < desired) {
      const i = st.agents.length;
      const el = document.createElement("div");
      const color = colors[i % colors.length];
      el.className = "leo-swarm-cursor";
      el.style.setProperty("--cursor-color", color);
      el.innerHTML = cursorMarkup(i, color);
      el.style.opacity = "0";
      st.agentLayer.appendChild(el);
      const x = innerWidth * (0.12 + (i % 4) * 0.22);
      const y = innerHeight * (0.2 + Math.floor(i / 4) * 0.18);
      el.style.transform = "translate3d(" + x + "px," + y + "px,0)";
      st.agents.push({el, x, y, color});
    }
    if (st.hud) {
      const label = st.hud.querySelector("#leo-swarm-status");
      if (label) label.textContent = st.agents.length + " AI Agent tersedia · tim aktif mengikuti jumlah komponen";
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
    await wait(90/motionSpeed(st));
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
      await wait(65/motionSpeed(st));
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

  function showCursorTap(st, agent, x, y) {
    const pulse = document.createElement("span");
    pulse.className = "leo-swarm-tap";
    pulse.style.setProperty("--cursor-color", agent.color);
    pulse.style.left = x + "px";
    pulse.style.top = y + "px";
    st.agentLayer.appendChild(pulse);
    setTimeout(() => pulse.remove(), 460);
  }

  function move(st, index, x, y) {
    const a = st.agents[index % st.agents.length];
    const sx = a.x, sy = a.y;
    const startScrollY = window.scrollY;
    const distance = Math.hypot(x - sx, y - sy);
    // Longer travel time plus quintic easing keeps every cursor glide
    // consistent, including long jumps between components.
    const duration = clamp(distance / (motionSpeed(st) * 1.55), 320, 1450);
    a.el.style.opacity = "1";
    a.moving = true;
    const start = performance.now();
    return new Promise(resolve => {
      function frame(now) {
        if (!st.running) {
          a.moving = false;
          return resolve();
        }
        const p = clamp((now - start) / duration, 0, 1);
        const ease = p < .5
          ? 16 * p * p * p * p * p
          : 1 - Math.pow(-2 * p + 2, 5) / 2;
        // Cursor coordinates are viewport-based, so compensate continuously
        // for page scrolling while preserving the same document-space point.
        const scrollShift = window.scrollY - startScrollY;
        a.x = sx + (x - sx) * ease;
        a.y = sy + (y - sy) * ease - scrollShift;
        a.el.style.transform = "translate3d(" + a.x + "px," + a.y + "px,0)";
        if (p < 1) requestAnimationFrame(frame);
        else {
          a.moving = false;
          showCursorTap(st, a, a.x, a.y);
          resolve();
        }
      }
      requestAnimationFrame(frame);
    });
  }

  function startIndependentAutoScroll(st) {
    const html = document.documentElement;
    const body = document.body;
    // Temporarily neutralize smooth-scroll and scroll-snap CSS so the tiny
    // frame-by-frame increments are not repeatedly interrupted by the page.
    st.scrollStyleBackup = {
      htmlBehavior: html.style.getPropertyValue("scroll-behavior"),
      htmlBehaviorPriority: html.style.getPropertyPriority("scroll-behavior"),
      bodyBehavior: body.style.getPropertyValue("scroll-behavior"),
      bodyBehaviorPriority: body.style.getPropertyPriority("scroll-behavior"),
      htmlSnap: html.style.getPropertyValue("scroll-snap-type"),
      htmlSnapPriority: html.style.getPropertyPriority("scroll-snap-type"),
      bodySnap: body.style.getPropertyValue("scroll-snap-type"),
      bodySnapPriority: body.style.getPropertyPriority("scroll-snap-type")
    };
    html.style.setProperty("scroll-behavior","auto","important");
    body.style.setProperty("scroll-behavior","auto","important");
    html.style.setProperty("scroll-snap-type","none","important");
    body.style.setProperty("scroll-snap-type","none","important");

    let last = 0;
    const scroller = document.scrollingElement || html;
    let lastScrollY = scroller.scrollTop;
    const pixelsPerSecond = 38;
    const tick = now => {
      if (!st.running) return;
      const current = scroller.scrollTop;
      if (last && st.auto) {
        const delta = Math.min(40, Math.max(0, now - last));
        const maxHeight = Math.max(scroller.scrollHeight, html.scrollHeight, body.scrollHeight);
        const maxScroll = Math.max(0, maxHeight - innerHeight);
        if (current < maxScroll - 0.5) {
          const next = Math.min(maxScroll, current + pixelsPerSecond * delta / 1000);
          scroller.scrollTop = next;
          if (Math.abs(scroller.scrollTop - next) > 0.5) {
            window.scrollTo({top:next, left:0, behavior:"instant"});
          }
        }
      }
      const updatedScrollY = scroller.scrollTop;
      const scrollDelta = updatedScrollY - lastScrollY;
      if (Math.abs(scrollDelta) > 0.01) {
        st.agents.forEach(agent => {
          if (!agent.moving && agent.el && agent.el.isConnected) {
            agent.y -= scrollDelta;
            agent.el.style.transform = "translate3d(" + agent.x + "px," + agent.y + "px,0)";
          }
        });
        // Every fixed overlay in the swarm layer must follow the same document
        // point as its source component while the page scrolls. Use the
        // independent CSS translate property so cursor transforms and animated
        // left/top transitions remain untouched.
        st.agentLayer.querySelectorAll(":scope > *:not(.leo-swarm-cursor):not(.leo-swarm-typing)").forEach(overlay => {
          const offset = (Number(overlay.dataset.swarmScrollOffset) || 0) - scrollDelta;
          overlay.dataset.swarmScrollOffset = String(offset);
          overlay.style.translate = "0px " + offset + "px";
        });
      }
      lastScrollY = updatedScrollY;
      last = now;
      st.scrollFrame = requestAnimationFrame(tick);
    };
    st.scrollFrame = requestAnimationFrame(tick);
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
    const duration = clamp(Math.abs(delta) * 0.9, 760, 1900) / Math.max(.9, motionSpeed(st));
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
      el.style.transition = "width "+(190/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),height "+(260/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1)";
      el.style.width = w+"px";
      el.style.height = h+"px";
      el.dataset.size = Math.round(w)+" × "+Math.round(h);
    });
    return el;
  }

  async function dragComponentOutline(st, agentIndex, el, color) {
    if (!st.running || !st.agents[agentIndex]) return;
    const rect = el.getBoundingClientRect();
    if (rect.width < 4 || rect.height < 4) return;
    const left = clamp(rect.left, 6, innerWidth - 6);
    const top = clamp(rect.top, 6, innerHeight - 6);
    const right = clamp(rect.right, 6, innerWidth - 6);
    const bottom = clamp(rect.bottom, 6, innerHeight - 6);
    const width = Math.max(4, Math.min(rect.width, innerWidth - left - 4));
    const height = Math.max(4, Math.min(rect.height, innerHeight - top - 4));
    const agent = st.agents[agentIndex];

    // One continuous, synchronized mouse gesture: the outline grows only
    // as the visible cursor travels from the upper-left to lower-right.
    const outline = document.createElement("div");
    outline.className = "leo-swarm-ghost";
    outline.style.setProperty("--cursor-color", color);
    Object.assign(outline.style, {
      position:"fixed", left:left+"px", top:top+"px",
      width:"1px", height:"1px", boxSizing:"border-box",
      border:"1px solid "+color, borderRadius:getComputedStyle(el).borderRadius || "0",
      background:"rgba(130,130,130,.07)", opacity:".78", pointerEvents:"none",
      boxShadow:"0 0 5px "+color+"55", transition:"none"
    });
    const click = document.createElement("div");
    Object.assign(click.style, {
      position:"fixed", left:(left-5)+"px", top:(top-5)+"px",
      width:"10px", height:"10px", border:"2px solid "+color,
      borderRadius:"50%", background:color+"33", pointerEvents:"none",
      boxShadow:"0 0 8px "+color, opacity:"1", zIndex:"2147482630"
    });
    st.agentLayer.append(outline, click);

    // Move to the exact start corner before pressing.
    await move(st, agentIndex, left, top);
    if (!st.running) {
      outline.remove();
      click.remove();
      return;
    }
    await wait(90 / st.speed);
    click.style.transition = "opacity 160ms ease, transform 160ms ease";
    click.style.opacity = "0";
    click.style.transform = "scale(.55)";

    const startX = left, startY = top;
    const distance = Math.hypot(right-startX, bottom-startY);
    const duration = clamp(distance / (motionSpeed(st) * 1.55), 420, 1500);
    const started = performance.now();
    await new Promise(resolve => {
      function dragFrame(now) {
        if (!st.running) return resolve();
        const p = clamp((now-started)/duration, 0, 1);
        const eased = 1 - Math.pow(1-p, 3);
        const x = startX + (right-startX)*eased;
        const y = startY + (bottom-startY)*eased;
        agent.x = x;
        agent.y = y;
        agent.el.style.opacity = "1";
        agent.el.style.transform = "translate3d("+x+"px,"+y+"px,0)";
        outline.style.width = Math.max(1, x-startX)+"px";
        outline.style.height = Math.max(1, y-startY)+"px";
        if (p < 1) requestAnimationFrame(dragFrame);
        else resolve();
      }
      requestAnimationFrame(dragFrame);
    });
    await wait(100 / st.speed);
    outline.remove();
    click.remove();
  }

  async function traceComponentOutline(st, agentIndex, el, color, segmentIndex = 0, segmentCount = 1) {
    const rect = el.getBoundingClientRect();
    if (rect.width < 6 || rect.height < 6) return;
    const cs = getComputedStyle(el);
    const radiusText = cs.borderRadius || "0";
    const radiusValue = parseFloat(radiusText) || 0;
    const isRound = radiusText.includes("%") && radiusValue >= 40 ||
      radiusValue >= Math.min(rect.width, rect.height) * .42;
    const left = rect.left + 1;
    const top = rect.top + 1;
    const width = Math.max(4, rect.width - 2);
    const height = Math.max(4, rect.height - 2);

    // One shared luminous outline; multiple cursors divide the tracing route.
    if (segmentIndex === 0) {
      const outline = document.createElement("div");
      outline.className = "leo-swarm-ghost";
      outline.style.setProperty("--cursor-color", color);
      Object.assign(outline.style, {
        left:left+"px", top:top+"px", width:width+"px", height:height+"px",
        boxSizing:"border-box", border:"1px solid "+color,
        borderRadius:cs.borderRadius || "0", background:"transparent",
        boxShadow:"0 0 10px "+color+"88, inset 0 0 5px "+color+"33",
        opacity:"1", pointerEvents:"none"
      });
      st.agentLayer.appendChild(outline);
      st._activeOutlines ||= new Set();
      st._activeOutlines.add(outline);
      // Remove after the final tracing cursor finishes its section.
      outline.dataset.traceCount = String(segmentCount);
    }

    let points;
    if (isRound) {
      const cx = left + width/2, cy = top + height/2;
      points = Array.from({length:97}, (_,i) => {
        const a = -Math.PI/2 + (i/96) * Math.PI*2;
        return [cx + Math.cos(a)*width/2, cy + Math.sin(a)*height/2];
      });
    } else {
      const corners = [[left,top],[left+width,top],[left+width,top+height],[left,top+height],[left,top]];
      points = [];
      for (let side=0; side<4; side++) {
        const [ax,ay] = corners[side], [bx,by] = corners[side+1];
        for (let step=0; step<16; step++) {
          const p=step/16;
          points.push([ax+(bx-ax)*p, ay+(by-ay)*p]);
        }
      }
      points.push(corners[4]);
    }
    const from = Math.floor(segmentIndex * (points.length-1) / segmentCount);
    const to = Math.floor((segmentIndex+1) * (points.length-1) / segmentCount);
    for (let i=from; i<=to; i++) {
      if (!st.running) break;
      const [x,y] = points[i];
      await move(st, agentIndex, clamp(x,6,innerWidth-6), clamp(y,6,innerHeight-6));
    }
    if (st._activeOutlines) {
      const outlines = Array.from(st._activeOutlines);
      const outline = outlines.find(node => node.dataset.traceCount === String(segmentCount));
      if (outline) {
        const remaining = Math.max(0, Number(outline.dataset.remaining ?? segmentCount-1));
        outline.dataset.remaining = String(remaining);
        if (remaining === 0 || !st.running) {
          outline.remove();
          st._activeOutlines.delete(outline);
        }
      }
    }
  }

  async function typeTextLayer(st, text, element, rect, color, typingAgent, rectProvider) {
    text = (text || "").trim().replace(/\s+/g, " ");
    if (!text) return;
    const cs = getComputedStyle(element);
    const typing = document.createElement("div");
    typing.className = "leo-swarm-typing";
    typing.style.setProperty("--cursor-color", color);
    // The typing layer is anchored to the live DOM element, not the viewport
    // coordinates captured before auto-scroll. This keeps long paragraphs,
    // caret, and wrapping locked to their own component on every scroll frame.
    const readRect = typeof rectProvider === "function"
      ? rectProvider
      : () => element && element.isConnected ? element.getBoundingClientRect() : rect;
    const syncBounds = () => {
      if (!typing.isConnected || !st.running) return;
      const live = readRect() || rect;
      const width = Math.max(1, live.width || rect.width);
      const height = Math.max(1, live.height || rect.height);
      Object.assign(typing.style, {
        left:(live.left ?? rect.left)+"px", top:(live.top ?? rect.top)+"px",
        width:width+"px", height:height+"px",
        maxWidth:width+"px", maxHeight:height+"px"
      });
      typing._boundsFrame = requestAnimationFrame(syncBounds);
    };
    Object.assign(typing.style, {
      left:rect.left+"px", top:rect.top+"px",
      width:Math.max(1, rect.width)+"px",
      height:Math.max(1, rect.height)+"px",
      maxWidth:Math.max(1, rect.width)+"px",
      maxHeight:Math.max(1, rect.height)+"px",
      color:cs.color, font:cs.font, lineHeight:cs.lineHeight,
      letterSpacing:cs.letterSpacing, textAlign:cs.textAlign,
      textIndent:cs.textIndent, whiteSpace:"normal",
      overflowWrap:"anywhere", wordBreak:"normal"
    });
    st.agentLayer.appendChild(typing);
    syncBounds();
    // Once the field is clicked, only the caret remains visible.
    if (typingAgent && typingAgent.el) typingAgent.el.style.opacity = "0";
    const stride = Math.max(1, Math.ceil(text.length / 64));
    for (let i = stride; i <= text.length && st.running; i += stride) {
      typing.textContent = text.slice(0, i);
      await wait(6 / st.speed);
    }
    typing.textContent = text;
    await wait(420 / st.speed);
    if (typing._boundsFrame) cancelAnimationFrame(typing._boundsFrame);
    typing.remove();
  }

  async function typeLayer(st, task, x, y, width, height, color, typingAgent) {
    const text = (task.el.innerText || task.el.textContent || "").trim().replace(/\\s+/g, " ");
    await typeTextLayer(st, text, task.el, {left:x,top:y,width,height}, color, typingAgent);
  }

  async function buildHeroName(st, name, leadIndex) {
    const nodes = Array.from(name.childNodes).filter(node =>
      node.nodeType === Node.TEXT_NODE && node.textContent.trim()
    );
    const firstText = nodes[0];
    const second = name.querySelector("span");
    if (!firstText || !second || st.agents.length < 2) return false;
    const firstRange = document.createRange();
    firstRange.selectNodeContents(firstText);
    const firstRect = firstRange.getBoundingClientRect();
    const secondRect = second.getBoundingClientRect();
    const lead = st.agents[leadIndex];
    const copyIndex = (leadIndex + 1) % st.agents.length;
    const copier = st.agents[copyIndex];

    status(st, "Cursor pertama mengetik LEONARDO pada baris nama utama.");
    await move(st, leadIndex, clamp(firstRect.left,8,innerWidth-8), clamp(firstRect.top,8,innerHeight-8));
    await typeTextLayer(st, "LEONARDO", name, firstRect, lead.color, null, () => firstRange.getBoundingClientRect());
    if (!st.running) return true;

    // Cursor kedua visibly copies the completed first line before continuing
    // on the separate second line; other component workers remain independent.
    status(st, "Cursor kedua menyalin teks LEONARDO, lalu melanjutkan GURUH KENCANA.");
    await move(st, copyIndex, clamp(firstRect.left,8,innerWidth-8), clamp(firstRect.top,8,innerHeight-8));
    const copied = ghost(st, firstRect.left, firstRect.top, Math.max(8,firstRect.width), Math.max(8,firstRect.height), copier.color);
    await move(st, copyIndex, clamp(firstRect.right,8,innerWidth-8), clamp(firstRect.bottom,8,innerHeight-8));
    await wait(75/motionSpeed(st));
    copied.remove();
    await move(st, copyIndex, clamp(secondRect.left,8,innerWidth-8), clamp(secondRect.top,8,innerHeight-8));

    // The GURUH KENCANA line gets its own assistant crew while the second
    // cursor types. These helpers work only on the second-line rectangle.
    const assistantA = (leadIndex + 2) % st.agents.length;
    const assistantB = (leadIndex + 3) % st.agents.length;
    const lineCrew = async (agentIndex, role) => {
      const agent = st.agents[agentIndex];
      if (!agent || agentIndex === leadIndex || agentIndex === copyIndex) return;
      const left = clamp(secondRect.left + 2, 6, Math.max(6, innerWidth-6));
      const right = clamp(secondRect.right - 2, 6, Math.max(6, innerWidth-6));
      const top = clamp(secondRect.top + secondRect.height * .5, 6, Math.max(6, innerHeight-6));
      agent.el.style.opacity = "1";
      if (role === "prepare") {
        await move(st, agentIndex, left, top);
        const guide = ghost(st, left, secondRect.top, Math.max(8, right-left), Math.max(5, secondRect.height), agent.color);
        await move(st, agentIndex, right, top);
        await wait(65/motionSpeed(st));
        guide.remove();
      } else {
        await move(st, agentIndex, left, top);
        await move(st, agentIndex, (left+right)/2, top);
        await move(st, agentIndex, right, top);
        await move(st, agentIndex, right, clamp(secondRect.bottom-2, 6, Math.max(6, innerHeight-6)));
      }
      agent.el.style.opacity = "0";
    };
    status(st, "Dua asisten menyiapkan area baris kedua secara bergantian agar tidak memotong jalur cursor pengetik.");
    await lineCrew(assistantA, "prepare");
    status(st, "Cursor kedua mengetik GURUH KENCANA pada area judul yang sudah disiapkan.");
    await typeTextLayer(st, "GURUH KENCANA", second, secondRect, copier.color, null, () => second.getBoundingClientRect());
    status(st, "Asisten terakhir memeriksa hasil pengetikan tanpa melintasi area cursor utama.");
    await lineCrew(assistantB, "check");
    name.classList.add("swarm-built");
    name.querySelectorAll("[data-swarm-item]").forEach(child => child.classList.add("swarm-built"));
    return true;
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
      transition:"left "+(520/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),top "+(520/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),width "+(520/motionSpeed(st))+"ms ease,height "+(520/motionSpeed(st))+"ms ease,opacity .3s ease"
    });
    copy.dataset.size = "AGENT "+(agentIndex+1)+" · REPLICATE";
    st.agentLayer.appendChild(copy);
    status(st, "AI Agent "+(agentIndex+1)+" menyalin blueprint Agent "+(team.leader+1)+" pada kolom ini, lalu mengadaptasi kontennya.");
    await move(st, agentIndex, from.left+from.width*.5, from.top+from.height*.5);
    await wait(90/motionSpeed(st));
    copy.style.left=to.left+"px";
    copy.style.top=to.top+"px";
    copy.style.width=to.width+"px";
    copy.style.height=to.height+"px";
    await move(st, agentIndex, to.left+to.width*.5, to.top+Math.min(45,to.height*.25));
    await wait(420/motionSpeed(st));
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
    await wait(650/motionSpeed(st));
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
    copy.style.transition = "left "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),top "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),width "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),height "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),opacity .18s ease";
    copy.style.left = target.left+"px";
    copy.style.top = target.top+"px";
    copy.style.width = width+"px";
    copy.style.height = height+"px";
    await wait(590/motionSpeed(st));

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

  async function replicateLayoutFromPrevious(st, target, agentIndex) {
    if (!target || !st.agents[agentIndex]) return;
    let source = null;
    let label = "COMPONENT";
    const isAboutParagraph = target.matches(".about-content p");

    if (isAboutParagraph) {
      const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
      const index = paragraphs.indexOf(target);
      if (index <= 0) return;
      // Strict hand-off chain: paragraph 2 copies paragraph 1,
      // paragraph 3 copies paragraph 2, using the same alignment anchors.
      source = paragraphs[index - 1];
      label = "PARAGRAPH " + (index + 1);
    } else {
      const parent = target.parentElement;
      if (!parent) return;
      const siblings = Array.from(parent.children).filter(el =>
        el !== target &&
        (el.classList.contains("card") === target.classList.contains("card")) &&
        (el.classList.contains("documentation-gallery") === target.classList.contains("documentation-gallery"))
      );
      const targetPosition = Array.from(parent.children).indexOf(target);
      source = siblings.filter(el => Array.from(parent.children).indexOf(el) < targetPosition).slice(-1)[0] || target.previousElementSibling;
      label = target.classList.contains("documentation-gallery") ? "DOCUMENTATION COLUMN" :
        target.classList.contains("card") ? "PROFILE CARD" : "LAYOUT COLUMN";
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
      zIndex:"2147482620", opacity:"0.7", pointerEvents:"none",
      outline:"1px solid "+agent.color,
      outlineOffset:"1px", borderRadius:computed.borderRadius,
      boxShadow:"0 0 7px "+agent.color+"44",
      transform:"none", transformOrigin:"top left",
      transition:"left "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),top "+(560/motionSpeed(st))+"ms cubic-bezier(.2,.8,.2,1),width "+(560/motionSpeed(st))+"ms ease,height "+(560/motionSpeed(st))+"ms ease,opacity .2s ease"
    });
    copy.setAttribute("aria-hidden","true");
    st.agentLayer.appendChild(copy);

    status(st, isAboutParagraph
      ? "Cursor menahan seluruh teks paragraf sebelumnya, lalu memindahkannya tepat ke posisi paragraf berikutnya."
      : "Cursor menyalin layout " + label + " dengan titik awal dan titik tujuan yang sejajar.");
    if (isAboutParagraph) {
      copy.dataset.liveScroll = "1";
      // Keep the paragraph-copy animation inside the visible part of the About
      // section. The page may continue scrolling, so recalculate the safe
      // viewport/section intersection and both paragraph positions each frame.
      const about = target.closest(".about-content");
      const section = target.closest("#about") || about;
      const duration = 560 / st.speed;
      const started = performance.now();
      await new Promise(resolve => {
        const frame = now => {
          if (!st.running) return resolve();
          const p = clamp((now - started) / duration, 0, 1);
          const ease = p < .5 ? 4*p*p*p : 1 - Math.pow(-2*p+2,3)/2;
          const aRect = about ? about.getBoundingClientRect() : {left:0,right:innerWidth,top:0,bottom:innerHeight};
          const sRect = section ? section.getBoundingClientRect() : aRect;
          const safeLeft = Math.max(8, aRect.left, sRect.left);
          const safeRight = Math.min(innerWidth - 8, aRect.right, sRect.right);
          const safeTop = Math.max(8, aRect.top, sRect.top);
          const safeBottom = Math.min(innerHeight - 8, aRect.bottom, sRect.bottom);
          const safeWidth = Math.max(1, safeRight - safeLeft);
          const safeHeight = Math.max(1, safeBottom - safeTop);
          const liveFrom = source.getBoundingClientRect();
          const liveTo = target.getBoundingClientRect();
          const width = Math.max(1, Math.min(liveFrom.width, liveTo.width, safeWidth));
          const height = Math.max(1, Math.min(liveFrom.height, liveTo.height, safeHeight));
          const startX = clamp(liveFrom.left + liveFrom.width * .5 - width * .5, safeLeft, safeRight - width);
          const startY = clamp(liveFrom.top + liveFrom.height * .5 - height * .5, safeTop, safeBottom - height);
          const endX = clamp(liveTo.left + liveTo.width * .5 - width * .5, safeLeft, safeRight - width);
          const endY = clamp(liveTo.top + liveTo.height * .5 - height * .5, safeTop, safeBottom - height);
          const left = clamp(startX + (endX - startX) * ease, safeLeft, safeRight - width);
          const top = clamp(startY + (endY - startY) * ease, safeTop, safeBottom - height);
          copy.style.left = left + "px";
          copy.style.top = top + "px";
          copy.style.width = width + "px";
          copy.style.height = height + "px";
          copy.style.maxWidth = safeWidth + "px";
          copy.style.maxHeight = safeHeight + "px";
          const cursor = st.agents[copyAgentIndex];
          if (cursor) {
            cursor.x = clamp(left, safeLeft, safeRight - 1);
            cursor.y = clamp(top, safeTop, safeBottom - 1);
            cursor.el.style.transform = "translate3d(" + cursor.x + "px," + cursor.y + "px,0)";
          }
          if (p < 1) requestAnimationFrame(frame);
          else resolve();
        };
        requestAnimationFrame(frame);
      });
    } else {
      await move(st, copyAgentIndex, sourceX, sourceY);
      await wait(65/motionSpeed(st));
      copy.style.left = targetX+"px";
      copy.style.top = targetY+"px";
      copy.style.width = to.width+"px";
      copy.style.height = to.height+"px";
      await move(st, copyAgentIndex, targetX + to.width, targetY + to.height);
      await wait(70/motionSpeed(st));
    }
    copy.style.opacity = "0";
    await wait(110);
    copy.remove();
  }

  async function assistComponent(st, task, agentIndex, role) {
    if (!st.running || !st.agents[agentIndex]) return;
    const el = task.el;
    const rect = el.getBoundingClientRect();
    if (rect.width < 3 || rect.height < 3) return;
    const pad = 5;
    const left = clamp(rect.left + pad, 6, Math.max(6, innerWidth - 6));
    const right = clamp(rect.right - pad, 6, Math.max(6, innerWidth - 6));
    const top = clamp(rect.top + pad, 6, Math.max(6, innerHeight - 6));
    const bottom = clamp(rect.bottom - pad, 6, Math.max(6, innerHeight - 6));
    const agent = st.agents[agentIndex];
    agent.el.style.opacity = "1";
    if (role === "photo-frame") {
      // Profile frames keep their real silhouette (arch/circle/etc.).
      // The outline is revealed from lower-left toward upper-right.
      const frame = document.createElement("div");
      frame.className = "leo-swarm-ghost";
      frame.style.setProperty("--cursor-color", agent.color);
      const frameStyle = getComputedStyle(el);
      Object.assign(frame.style, {
        position:"fixed", left:rect.left+"px", top:rect.top+"px",
        width:Math.max(3,rect.width)+"px", height:Math.max(3,rect.height)+"px",
        boxSizing:"border-box", border:"1.5px solid "+agent.color,
        borderRadius:frameStyle.borderRadius || "0",
        background:"transparent", opacity:"1", pointerEvents:"none",
        boxShadow:"0 0 12px "+agent.color+"aa",
        clipPath:"inset(100% 100% 0 0)",
        transition:"clip-path 760ms cubic-bezier(.2,.8,.2,1)"
      });
      st.agentLayer.appendChild(frame);
      await move(st, agentIndex,
        clamp(rect.left,6,innerWidth-6), clamp(rect.bottom,6,innerHeight-6));
      await wait(35/motionSpeed(st));
      frame.style.clipPath = "inset(0 0 0 0)";
      await move(st, agentIndex,
        clamp(rect.right,6,innerWidth-6), clamp(rect.top,6,innerHeight-6));
      await wait(180/motionSpeed(st));
      frame.remove();
    } else if (role === "copy") {
      // A second cursor click-drags a translucent visual copy from
      // the component's upper-left toward its lower-right corner.
      const copy = el.cloneNode(true);
      copy.className = "leo-swarm-drag-copy";
      copy.querySelectorAll("[id]").forEach(node => node.removeAttribute("id"));
      copy.removeAttribute("id");
      copy.querySelectorAll("[data-swarm-item]").forEach(node => node.removeAttribute("data-swarm-item"));
      copy.querySelectorAll("script,style,video,audio,iframe").forEach(node => node.remove());
      Object.assign(copy.style, {
        position:"fixed", left:rect.left+"px", top:rect.top+"px",
        width:rect.width+"px", height:rect.height+"px",
        margin:"0", boxSizing:"border-box", overflow:"hidden",
        zIndex:"2147482620", opacity:"0.7", pointerEvents:"none",
        outline:"1px solid "+agent.color, outlineOffset:"1px",
        borderRadius:getComputedStyle(el).borderRadius || "0",
        transform:"none", transition:"opacity .18s ease"
      });
      st.agentLayer.appendChild(copy);
      await move(st, agentIndex, left, top);
      await wait(55/motionSpeed(st));
      await move(st, agentIndex, right, bottom);
      await wait(90/motionSpeed(st));
      copy.style.opacity = "0";
      await wait(100/motionSpeed(st));
      copy.remove();
    } else if (role === "fill") {
      // Assistant follows the actual text rows, as if preparing each line
      // for the lead cursor to enter and complete.
      const range = document.createRange();
      range.selectNodeContents(el);
      const rows = Array.from(range.getClientRects()).filter(r => r.width > 2 && r.height > 2);
      const targets = rows.length ? rows.slice(0, 8) : [{left,top,width:right-left,height:bottom-top}];
      for (const row of targets) {
        if (!st.running) break;
        const x = clamp(row.left + Math.min(8, row.width * .15), 6, Math.max(6, innerWidth-6));
        const y = clamp(row.top + row.height * .55, 6, Math.max(6, innerHeight-6));
        await move(st, agentIndex, x, y);
        const mark = ghost(st, x, y, Math.max(8, Math.min(row.width * .32, 54)), Math.max(3, row.height * .35), agent.color);
        await wait(45 / st.speed);
        mark.remove();
      }
    } else {
      // Rectangular components use one direct click-and-drag gesture:
      // start at the upper-left corner and finish at the lower-right.
      // Only genuinely circular/elliptical components keep perimeter tracing.
      const shapeStyle = getComputedStyle(el);
      const radiusText = shapeStyle.borderRadius || "0";
      const radiusValue = parseFloat(radiusText) || 0;
      const minSide = Math.min(rect.width, rect.height);
      const isCircular = (radiusText.includes("%") && radiusValue >= 45) ||
        radiusValue >= minSide * 0.45;

      if (isCircular) {
        await traceComponentOutline(st, agentIndex, el, agent.color, role.segmentIndex || 0, role.segmentCount || 1);
      } else {
        await dragComponentOutline(st, agentIndex, el, agent.color);
      }
    }
    agent.el.style.opacity = "0";
  }

  async function buildWithTeam(st, task, leadIndex) {
    if (!task || task._swarmBusy) return;
    task._swarmBusy = true;
    const el = task.el;
    const isHeroName = el.matches && el.matches(".hero-text h1");
    const isNavItem = el.matches && el.matches("header a, nav a, .nav-links a, .navbar a, .menu a");
    const isPhotoFrame = el.matches && el.matches(".about-photo-frame, .hero-photo-frame");
    const isProfileImage = el.matches && el.matches("img.about-photo, img.hero-photo");
    try {
      if (isPhotoFrame) {
        // The frame outline is completed first; its helper cursor follows after.
        await build(st, task, (leadIndex+1)%st.agents.length);
        await assistComponent(st, task, leadIndex, "photo-frame");
      } else {
        // build() now owns the single outline -> single copy -> typing sequence.
        // Do not launch additional cursor gestures after typing is complete.
        await build(st, task, leadIndex);
      }
    } finally {
      task._swarmBusy = false;
    }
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
    const isHeroName = el.matches && el.matches(".hero-text h1");
    if (isHeroName) {
      const completed = await buildHeroName(st, el, agentIndex);
      if (completed) {
        st.done++;
        const bar = st.hud.querySelector(".swarm-bar i");
        if (bar) bar.style.width = (st.done / st.total * 100) + "%";
        status(st, "Nama utama selesai: LEONARDO disusun cursor pertama, GURUH KENCANA dilanjutkan cursor kedua.");
        return;
      }
    }
    // Keep one cursor for the complete About paragraph sequence. It finishes
    // paragraph 1, travels downward, then types paragraph 2 and paragraph 3.
    if (isAboutParagraph) {
      if (Number.isInteger(st.aboutCursorIndex)) agentIndex = st.aboutCursorIndex;
      else st.aboutCursorIndex = agentIndex;
    }
    const a = st.agents[agentIndex];
    if (isAboutParagraph) {
      const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
      if (paragraphs.indexOf(el) > 0) {
        // Finish the translucent drag-copy before this target is revealed or
        // typed into. Other independent agents remain free to copy elsewhere.
        await replicateLayoutFromPrevious(st, el, agentIndex);
      }
    } else if (el.matches && (el.matches(".card, .documentation-gallery"))) {
      // The destination stays untouched until its component copy has landed.
      await replicateLayoutFromPrevious(st, el, agentIndex);
    }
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
    const isPhotoFrame = el.matches && el.matches(".about-photo-frame, .hero-photo-frame");
    const isTextTarget = el.matches && el.matches(
      "h1,h2,h3,h4,p,li,small,strong,span,a,button,label,figcaption," +
      ".tagline,.logo,.card-number,.closing-label,.closing-role,.notes-kicker," +
      ".hero-description,.card-hint,.card-detail,.engineering-copy,.instagram-details," +
      ".project-work-notes,.documentation-copy"
    );
    await move(st, agentIndex, x, y);
    if (!st.running) return;
    // Text inside an already-built column is not a new component to frame.
    // Its dedicated typing cursor only clicks into the text field; it must
    // never repeat click-and-drag or drag-and-copy.
    if (!isPhotoFrame && !isTextTarget) {
      await dragComponentOutline(st, agentIndex, el, a.color);
      if (!isHeroName && !el.matches("img")) {
        const copyIndex = (agentIndex + 1) % st.agents.length;
        await assistComponent(st, task, copyIndex, "copy");
      }
    }

    // Reveal structural columns immediately after their one-time outline.
    // Their child elements remain independently hidden and are built by
    // other cursors inside the now-visible, solid column.
    const isStructural = !el.matches ||
      !el.matches("img,h1,h2,h3,h4,p,li,small,strong,span,a,button,label,figcaption,.tagline,.logo,.card-number,.closing-label,.closing-role,.notes-kicker");
    if (isStructural) {
      el.classList.add("swarm-built");
      // Dense components get a fourth worker to map their inner text rows.
      // This assistant is only allocated when the current team has that slot.
      const innerWorkload = el.querySelectorAll("[data-swarm-item]").length;
      if (innerWorkload >= 3 && st.agents[agentIndex + 3]) {
        await assistComponent(st, task, agentIndex + 3, "fill");
      }
    }

    if (el.matches && el.matches("img")) {
      const target = el.getBoundingClientRect();
      const isProfilePhoto = el.matches(".about-photo,.hero-photo");
      const destX = target.left;
      const destY = target.top;
      const centerY = clamp(destY + target.height * .5, 8, innerHeight - 8);

      if (isProfilePhoto && (el.currentSrc || el.src)) {
        // Cursor 2 drags a small, real image copy in from outside the viewport.
        const dragIndex = agentIndex;
        const resizeIndex = (agentIndex + 1) % st.agents.length;
        const dragAgent = st.agents[dragIndex];
        const resizeAgent = st.agents[resizeIndex];
        const sourceX = innerWidth + Math.max(55, target.width * .45);
        const smallWidth = Math.max(14, target.width * .58);
        const smallHeight = Math.max(14, target.height * .58);
        const photo = document.createElement("img");
        photo.className = "leo-swarm-image-copy";
        photo.alt = "";
        photo.src = el.currentSrc || el.src;
        Object.assign(photo.style, {
          left: sourceX+"px",
          top: destY+"px",
          width: smallWidth+"px",
          height: smallHeight+"px",
          opacity:"0",
          outline:"1px solid #d6b56d", outlineOffset:"1px",
          borderRadius:getComputedStyle(el).borderRadius,
          transition:"left 900ms cubic-bezier(.2,.8,.2,1),top 900ms cubic-bezier(.2,.8,.2,1),width 760ms cubic-bezier(.2,.8,.2,1),height 760ms cubic-bezier(.2,.8,.2,1),opacity 180ms ease"
        });
        st.agentLayer.appendChild(photo);

        // Drag-copy: cursor 2 brings the photo from beyond the page edge
        // and drops its smaller copy at the upper-left of the photo frame.
        await move(st, dragIndex, sourceX+8, centerY);
        photo.style.opacity = "0.7";
        await wait(35/motionSpeed(st));
        photo.style.left = destX+"px";
        await move(st, dragIndex,
          clamp(destX+smallWidth*.5,8,innerWidth-8), centerY);
        await wait(160/motionSpeed(st));

        // Cursor 3 grips the lower-right corner and pulls outward until the
        // copied image matches the exact dimensions of the prepared frame.
        const startRight = destX+smallWidth;
        const startBottom = destY+smallHeight;
        await move(st, (resizeIndex), clamp(startRight,8,innerWidth-8), clamp(startBottom,8,innerHeight-8));
        resizeAgent.el.style.opacity = "1";
        photo.style.width = target.width+"px";
        photo.style.height = target.height+"px";
        await move(st, resizeIndex,
          clamp(destX+target.width,8,innerWidth-8),
          clamp(destY+target.height,8,innerHeight-8));
        await wait(790/motionSpeed(st));

        photo.style.opacity = "0";
        await wait(180/motionSpeed(st));
        photo.remove();
      } else {
        await move(st, agentIndex,
          clamp(target.left+target.width*.5,8,innerWidth-8), centerY);
        await wait(120/motionSpeed(st));
      }

      el.classList.add("swarm-built");
      st.done++;
      const bar = st.hud.querySelector(".swarm-bar i");
      if (bar) bar.style.width = (st.done/st.total*100)+"%";
      status(st, isProfilePhoto
        ? "Cursor 2 melakukan drag-copy foto dari luar halaman; cursor 3 menarik sudut kanan bawah untuk menyesuaikan ukuran ke bingkai."
        : "AI Agent "+(agentIndex+1)+" menampilkan gambar pada posisi target.");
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
    let typingAgentIndex = agentIndex;
    let typingAgent = a;
    if (isText) {
      // A separate cursor takes over only after the outline and one copy are
      // complete. It goes straight to the text and starts typing; it never
      // repeats click-and-drag or drag-and-copy for this same component.
      typingAgentIndex = (agentIndex + (isHeroName ? 0 : 2)) % st.agents.length;
      typingAgent = st.agents[typingAgentIndex];
      typingAgent.el.style.transition = "opacity .18s ease";
      typingAgent.el.style.opacity = "1";
      await move(st, typingAgentIndex,
        clamp(rect.left + 2, 6, innerWidth - 6),
        clamp(rect.top + 2, 6, innerHeight - 6));
      // One click into the existing text field, then hide the pointer.
      // Only the blinking caret remains visible while the text is typed.
      typingAgent.el.style.transition = "opacity .12s ease";
      typingAgent.el.style.opacity = "0";
      // Reveal the actual text while the dedicated typing cursor fills it.
      el.classList.add("swarm-built");
      await typeLayer(st, task, rect.left, rect.top, rect.width, rect.height, typingAgent.color, typingAgent);
      el.classList.remove("swarm-focus-outline");
      el.style.removeProperty("--swarm-focus-color");
    }

    el.classList.add("swarm-built");
    st.done++;
    // Hide the typing cursor after its text is complete. The outline cursor
    // has already finished its single gesture and is not reused for typing.
    if (!isAboutParagraph || typingAgentIndex !== agentIndex) {
      typingAgent.el.style.transition = "opacity .24s ease";
      typingAgent.el.style.opacity = "0";
    }
    if (typingAgentIndex !== agentIndex) {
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

  function teamSizeForTask(task) {
    const el = task.el;
    if (el.matches && el.matches(".hero-text h1")) return 4;
    if (el.matches && el.matches("img,.about-photo-frame,.hero-photo-frame")) return 3;
    const innerWorkload = el.querySelectorAll ? el.querySelectorAll("[data-swarm-item]").length : 0;
    return innerWorkload >= 3 ? 4 : 3;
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
    status(st, "Swarm bekerja dalam tim terkunci per komponen · setiap cursor bergerak halus dan mengikuti posisi halaman, baik scroll otomatis maupun manual.");
    await wait(220);
    // Scrolling runs on its own animation frame loop and never waits for a
    // cursor, drag-copy, or typing task to finish.
    startIndependentAutoScroll(st);

    // Global page queue: workers no longer wait for a section or page area
    // to enter the viewport. They claim the next available components from
    // the entire document while the independent auto-scroll keeps moving.
    const pending = st.tasks.slice();
    while (pending.length && st.running) {
      if (!st.running) break;
      growSwarm(st);

      // Keep each working group within a short document-distance window.
      // This preserves top-to-bottom progression without requiring targets
      // to be visible in the viewport before workers can start.
      const firstPendingRect = pending[0].el.getBoundingClientRect();
      const firstDocTop = firstPendingRect.top + window.scrollY;
      const batch = [];
      const teamSizes = [];
      let agentBudget = 0;
      for (let i = 0; i < pending.length && batch.length < Math.floor(st.maxAgentCount / 3);) {
        const task = pending[i];
        if (task.el.classList.contains("swarm-built")) { pending.splice(i, 1); continue; }

        // About paragraphs retain their required paragraph-by-paragraph order.
        if (task.el.matches && task.el.matches(".about-content p")) {
          const paragraphs = Array.from(st.stage.querySelectorAll(".about-content p"));
          const paragraphIndex = paragraphs.indexOf(task.el);
          if (paragraphIndex > 0 && !paragraphs[paragraphIndex - 1].classList.contains("swarm-built")) {
            i++;
            continue;
          }
        }

        // Preserve parent-before-child construction to avoid cursor conflicts.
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
        if (batch.length && docTop - firstDocTop > innerHeight * 0.38) break;

        // Team size follows the actual workload of this component. Three
        // agents handle placement/copy/typing; dense components receive a
        // fourth assistant to trace and prepare their inner content.
        const teamSize = teamSizeForTask(task);
        if (batch.length && agentBudget + teamSize > st.maxAgentCount) break;
        // Visibility is deliberately not checked: nearby tasks can be worked
        // on before auto-scroll brings them onto the screen.
        batch.push(task);
        teamSizes.push(teamSize);
        agentBudget += teamSize;
        pending.splice(i, 1);
      }
      if (!batch.length) {
        // A dependency may still be finishing in another worker.
        await wait(45);
        continue;
      }
      // Allocate non-overlapping cursor groups per component. Busy areas get
      // more concurrent teams; simple text targets keep a compact three-agent
      // crew. No cursor is shared by neighboring components in the same batch.
      const requested = Math.min(st.maxAgentCount, agentBudget);
      growSwarm(st, requested);
      st.agents.forEach(agent => {
        agent.el.style.transition = "opacity .18s ease";
        agent.el.style.opacity = "0";
      });
      let nextAgentIndex = 0;
      const teamJobs = batch.map((task, index) => {
        const assignedIndex = nextAgentIndex;
        nextAgentIndex += teamSizes[index];
        return buildWithTeam(st, task, assignedIndex);
      });
      await Promise.all(teamJobs);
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
    if (st.scrollFrame) cancelAnimationFrame(st.scrollFrame);
    if (st.scrollStyleBackup) {
      const b = st.scrollStyleBackup;
      const restoreStyle = (el, name, value, priority) => {
        if (value) el.style.setProperty(name, value, priority);
        else el.style.removeProperty(name);
      };
      restoreStyle(document.documentElement,"scroll-behavior",b.htmlBehavior,b.htmlBehaviorPriority);
      restoreStyle(document.body,"scroll-behavior",b.bodyBehavior,b.bodyBehaviorPriority);
      restoreStyle(document.documentElement,"scroll-snap-type",b.htmlSnap,b.htmlSnapPriority);
      restoreStyle(document.body,"scroll-snap-type",b.bodySnap,b.bodySnapPriority);
    }
    if (st.audio) st.audio.close().catch(() => {});
    st.running = false;
  }

  function goLive(st) {
    restore(st);
    window.scrollTo({top:0,behavior:"smooth"});
  }

  window.LeoSwarmRebuild = {run};
})();