/* MARYA DESIGN - page behaviour.
   Prices, names, photos and the Instagram link are in products.js.
   Buttons and other page text, in both languages, are in language.js. */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const smooth = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const EASE = "cubic-bezier(.2,.8,.2,1)", EASE_IO = "cubic-bezier(.76,0,.24,1)";

  /* runs paint(0..1) on every frame for ms milliseconds */
  function tween(ms, paint, done) {
    const start = performance.now();
    requestAnimationFrame(function frame(now) {
      const p = clamp01((now - start) / ms);
      if (paint(p) === false) return;
      if (p < 1) requestAnimationFrame(frame); else if (done) done();
    });
  }

  /* =====================================================================
     LANGUAGE
     ===================================================================== */
  const LANGS = { en: { code: "en", dir: "ltr", label: "English" }, ku: { code: "ckb", dir: "rtl", label: "کوردی" } };
  const isLang = (x) => x === "en" || x === "ku";
  const LANG_STORE = "marya-lang";

  /* order of choice: ?lang=ku in the link, then the visitor's last choice,
     then a phone set to Sorani Kurdish, then defaultLanguage in products.js */
  let lang = (() => {
    const asked = new URLSearchParams(location.search).get("lang");
    if (isLang(asked)) return asked;
    try { const kept = localStorage.getItem(LANG_STORE); if (isLang(kept)) return kept; } catch { /* storage is off */ }
    if ((navigator.languages || []).some((l) => /^(ckb|ku-(iq|ir|arab))/i.test(l))) return "ku";
    return isLang(SHOP.defaultLanguage) ? SHOP.defaultLanguage : "en";
  })();

  const t = (key, values = {}) => String(TEXT[lang][key] ?? TEXT.en[key] ?? "").replace(/\{(\w+)\}/g, (all, k) => (k in values ? values[k] : all));
  const tr = (p) => (lang === "ku" && p.ku ? { ...p, ...p.ku } : p);            // a hoodie in the current language
  const colorName = (c) => (lang === "ku" && c.ku ? c.ku : c.name);
  const money = (n) => `${Number(n).toLocaleString("en-US")} ${lang === "ku" && SHOP.currencyKu ? SHOP.currencyKu : SHOP.currency}`;
  const side = () => (root.dir === "rtl" ? -1 : 1);                             // "forward" is right in English, left in Kurdish

  function drawWords() {
    root.lang = LANGS[lang].code;
    root.dir = LANGS[lang].dir;
    document.title = t("pageTitle");
    $('meta[name="description"]').content = t("pageDescription");

    $$("[data-t]").forEach((el) => {
      const text = t(el.dataset.t);
      if (el.classList.contains("big")) {
        el.innerHTML = text.split(" ").map((w, i) => `<span class="w" style="--w:${i}"><span>${esc(w)}</span></span>`).join(" ");
      } else if (text.includes("{ig}")) {
        const name = document.createElement("bdi");
        name.dir = "ltr";
        name.textContent = SHOP.instagramName;
        const [before, after] = text.split("{ig}");
        el.replaceChildren(before, name, after);
      } else el.textContent = text;
    });
    $$("[data-t-label]").forEach((el) => el.setAttribute("aria-label", t(el.dataset.tLabel)));
    $$("[data-t-alt]").forEach((el) => { el.alt = t(el.dataset.tAlt); });

    const other = LANGS[lang === "en" ? "ku" : "en"];
    $("#langBtn").lang = other.code;
    $("#langBtn span").textContent = other.label;
    /* letters on a curve only join properly in Latin script, so Kurdish shows the brand name */
    $("#stampText").textContent = lang === "ku" ? "MARYA DESIGN / MARYA DESIGN / " : "MARYA DESIGN / EMBROIDERED / ";
  }

  /* =====================================================================
     SHOP DATA
     ===================================================================== */
  /* Every hoodie + color pair is one entry, used by the collection and by Save */
  const VARIANTS = PRODUCTS.flatMap((p, pi) => p.colors.map((c, ci) => ({ key: `${p.id}-${c.id}`, p, c, pi, ci })));
  const firstSide = (p) => (p.firstView === "back" ? "back" : "front");

  const state = { pi: 0, ci: 0, view: "front", size: SHOP.sizes.includes(SHOP.defaultSize) ? SHOP.defaultSize : SHOP.sizes[0] };
  const product = () => PRODUCTS[state.pi];
  const color = () => product().colors[state.ci];
  const keyNow = () => `${product().id}-${color().id}`;

  /* ---------- saved hoodies (kept on the visitor's phone) ---------- */
  const STORE = "marya-saved";
  let saved = new Set();
  try { saved = new Set(JSON.parse(localStorage.getItem(STORE) || "[]")); } catch { /* storage is off */ }
  const keepSaved = () => { try { localStorage.setItem(STORE, JSON.stringify([...saved])); } catch { /* storage is off */ } };

  $$("[data-ig]").forEach((a) => { a.href = SHOP.instagram; });
  $$("[data-ig-name]").forEach((el) => { el.textContent = SHOP.instagramName; });
  $("#year").textContent = new Date().getFullYear();
  $("#pTotal").textContent = PRODUCTS.length;

  /* the band needs two equal halves, each wider than the screen */
  const track = $("#bandTrack"), set = $(".band__set");
  for (let i = 0; i < 3; i++) track.append(set.cloneNode(true));

  let toastTimer;
  function toast(text) {
    const el = $("#toast");
    el.textContent = text;
    el.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-on"), 2400);
  }

  /* =====================================================================
     PRODUCT STAGE
     ===================================================================== */
  const card = $("#viewCard"), flip = $("#flip"), seg = $("#seg"), view = $("#view");
  const imgFront = $("#imgFront"), imgBack = $("#imgBack");

  function sweep(el) {
    if (calm) return;
    el.classList.remove("is-sweep");
    void el.offsetWidth;
    el.classList.add("is-sweep");
  }

  /* the stitched frame around the photo sews itself again for every hoodie */
  let frameRun = 0;
  function sewFrame() {
    const me = ++frameRun, line = $("#frameReveal");
    if (calm) { line.setAttribute("stroke-dashoffset", "0"); return; }
    line.setAttribute("stroke-dashoffset", "100");
    tween(1500, (p) => {
      if (me !== frameRun) return false;
      line.setAttribute("stroke-dashoffset", String(100 - smooth(p) * 100));
    });
  }

  /* English titles animate letter by letter. Kurdish letters join together,
     so a Kurdish line always moves as one piece. */
  function drawTitle() {
    const p = tr(product());
    let i = 0;
    $("#pTitle").innerHTML = `<span class="sr">${esc(t("hoodie", { name: p.name }))}</span>` + p.title.map((line) => {
      const parts = lang === "ku" ? [line] : [...line];
      const inner = parts.map((ch) => {
        const n = i;
        i += lang === "ku" ? 5 : 1;
        return `<span class="title__ch" data-i="${n}">${ch === " " ? "&nbsp;" : esc(ch)}</span>`;
      }).join("");
      return `<span class="title__line" aria-hidden="true">${inner}</span>`;
    }).join("");
  }
  function animateTitle(delay = 0) {
    if (calm) return;
    $$(".title__ch").forEach((ch) => ch.animate(
      [{ transform: `translateY(110%) rotate(${8 * side()}deg)` }, { transform: "none" }],
      { duration: 850, delay: delay + Number(ch.dataset.i) * 28, easing: EASE, fill: "backwards" }));
  }
  function fadeText() {
    if (calm) return;
    ["#pDesc", ".sides"].forEach((s, i) => $(s).animate(
      [{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
      { duration: 600, delay: 160 + i * 60, easing: EASE, fill: "backwards" }));
  }

  /* the price counts from the old number to the new one */
  let priceRun = 0, priceShown = null;
  function drawPrice(roll = false) {
    const me = ++priceRun, to = Number(product().price), from = priceShown;
    priceShown = to;
    const el = $("#pPrice");
    if (!roll || calm || from === null || from === to) { el.textContent = money(to); return; }
    tween(750, (p) => {
      if (me !== priceRun) return false;
      el.textContent = money(p === 1 ? to : Math.round((from + (to - from) * smooth(p)) / 250) * 250);
    });
  }

  function setView(which, animate = true) {
    state.view = which;
    if (!animate) flip.style.transition = "none";
    flip.classList.toggle("is-back", which === "back");
    if (!animate) { void flip.offsetWidth; flip.style.transition = ""; } else sweep(flip);
    seg.classList.toggle("is-back", which === "back");
    $$("button", seg).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === which)));
    imgFront.parentElement.setAttribute("aria-hidden", String(which !== "front"));
    imgBack.parentElement.setAttribute("aria-hidden", String(which !== "back"));
    $("#barImg").src = color()[which];
  }

  function labelImages() {
    const p = tr(product()), c = colorName(color()).toLowerCase();
    imgFront.alt = t("altFront", { name: p.name, color: c, note: p.frontNote });
    imgBack.alt = t("altBack", { name: p.name, color: c, note: p.backNote });
  }
  function setImages() {
    imgFront.src = color().front;
    imgBack.src = color().back;
    labelImages();
  }

  function drawText() {
    const p = tr(product());
    $("#pIndex").textContent = state.pi + 1;
    $("#pDesc").textContent = p.description;
    $("#pFront").textContent = p.frontNote;
    $("#pBack").textContent = p.backNote;
  }
  function drawBar() {
    $("#barName").textContent = tr(product()).name;
    $("#barMeta").textContent = `${state.size}${lang === "ku" ? "،" : ","} ${money(product().price)}`;
  }
  function drawColors() {
    const s = firstSide(product());
    $("#colors").innerHTML = product().colors.map((c, i) =>
      `<button type="button" data-ci="${i}" aria-pressed="${i === state.ci}"><img src="${esc(c[s])}" width="800" height="1000" alt="">${esc(colorName(c))}</button>`).join("");
  }
  function drawRail() {
    $("#rail").innerHTML = PRODUCTS.map((p, i) =>
      `<button type="button" data-pi="${i}" aria-pressed="false"><img src="${esc(p.colors[0][firstSide(p)])}" width="800" height="1000" alt=""></button>`).join("");
  }
  function labelRail() {
    $$("#rail button").forEach((b, i) => b.setAttribute("aria-label", tr(PRODUCTS[i]).name));
  }
  function markRail(scroll = true) {
    const rail = $("#rail");
    $$("button", rail).forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === state.pi));
      if (i !== state.pi || !scroll) return;
      const a = rail.getBoundingClientRect(), r = b.getBoundingClientRect();
      rail.scrollBy({ left: (r.left + r.width / 2) - (a.left + a.width / 2), behavior: calm ? "auto" : "smooth" });
    });
  }

  /* size buttons with the moving dot */
  function drawSizes() {
    $("#sizes").innerHTML = `<span class="sizes__dot" aria-hidden="true"></span>` + SHOP.sizes.map((s) =>
      `<button type="button" data-size="${esc(s)}" aria-pressed="false">${esc(s)}</button>`).join("");
  }
  function markSize() {
    $$("#sizes button").forEach((b) => {
      const on = b.dataset.size === state.size;
      b.setAttribute("aria-pressed", String(on));
      if (on) $(".sizes__dot").style.transform = `translateX(${b.offsetLeft}px)`;
    });
  }

  function markSaved() {
    const on = saved.has(keyNow());
    const b = $("#saveBtn");
    b.setAttribute("aria-pressed", String(on));
    $("span", b).textContent = t(on ? "saved" : "save");
    $$(".card").forEach((el) => $(".card__save", el).setAttribute("aria-pressed", String(saved.has(el.dataset.key))));
  }

  /* change hoodie: the old one leaves, the new one swings in */
  let run = 0;
  async function show(pi, ci = 0, dir = 1, which) {
    const me = ++run;
    const next = (pi + PRODUCTS.length) % PRODUCTS.length;
    const sameProduct = next === state.pi;
    const x = dir * side();
    state.pi = next;
    state.ci = ci;
    const nextView = which || (sameProduct ? state.view : firstSide(product()));

    drawColors(); drawBar(); markRail(); markSaved(); rememberInUrl();
    if (!sameProduct) { drawTitle(); drawText(); drawPrice(true); animateTitle(); fadeText(); }

    const from = getComputedStyle(card).transform;
    card.getAnimations().forEach((a) => a.cancel());
    card.style.transform = "";
    if (!calm) {
      const out = card.animate(
        [{ transform: from === "none" ? "translateX(0)" : from, opacity: 1 }, { transform: `translateX(${-x * 55}%) rotateY(${x * 32}deg) rotate(${-x * 5}deg)`, opacity: 0 }],
        { duration: 240, easing: "ease-in", fill: "forwards" });
      try { await out.finished; } catch { return; }
      if (me !== run) return;
    }
    setImages();
    setView(nextView, false);
    await Promise.race([Promise.all([imgFront, imgBack].map((im) => im.decode().catch(() => {}))), wait(700)]);
    if (me !== run) return;
    card.getAnimations().forEach((a) => a.cancel());
    sewFrame();
    sweep(flip);
    if (!calm) card.animate(
      [{ transform: `translateX(${x * 55}%) rotateY(${-x * 32}deg) rotate(${x * 5}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 780, easing: EASE });
  }
  const step = (d) => show(state.pi + d, 0, d);

  function openInStage(v, which) {
    $("#shop").scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    setTimeout(() => show(v.pi, v.ci, 1, which), calm ? 0 : 420);
  }

  $("#prevBtn").addEventListener("click", () => step(-1));
  $("#nextBtn").addEventListener("click", () => step(1));
  seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) setView(b.dataset.view); });
  $("#rail").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const i = Number(b.dataset.pi);
    if (i !== state.pi) show(i, 0, i > state.pi ? 1 : -1);
  });
  $("#colors").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    const i = Number(b.dataset.ci);
    if (i === state.ci) return;
    show(state.pi, i, i > state.ci ? 1 : -1);
    $(`#colors [data-ci="${i}"]`).focus({ preventScroll: true });
  });
  $("#sizes").addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    state.size = b.dataset.size; markSize(); drawBar();
  });

  /* tap = turn around, swipe = next hoodie, page still scrolls up and down */
  let drag = null;
  card.addEventListener("pointerdown", (e) => {
    if (e.button) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, moved: false };
  });
  card.addEventListener("pointermove", (e) => {
    if (drag && e.pointerId === drag.id) {
      drag.dx = e.clientX - drag.x;
      if (!drag.moved && Math.hypot(drag.dx, e.clientY - drag.y) > 8) { drag.moved = true; try { card.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ } }
      if (drag.moved && !calm) card.style.transform = `translateX(${drag.dx * .55}px) rotateY(${drag.dx * .09}deg) rotate(${drag.dx * .015}deg)`;
    } else if (e.pointerType === "mouse" && !calm) {
      const r = card.getBoundingClientRect();
      card.style.transform = `rotateY(${((e.clientX - r.left) / r.width - .5) * 12}deg) rotateX(${(.5 - (e.clientY - r.top) / r.height) * 9}deg)`;
    }
  });
  function settle() {
    const from = getComputedStyle(card).transform;
    card.style.transform = "";
    if (!calm && from !== "none") card.animate([{ transform: from }, { transform: "none" }], { duration: 600, easing: "cubic-bezier(.34,1.5,.5,1)" });
  }
  card.addEventListener("pointerup", (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, moved } = drag; drag = null;
    if (!moved) setView(state.view === "front" ? "back" : "front");
    else if (Math.abs(dx) > 52) step((dx < 0 ? 1 : -1) * side());
    else settle();
  });
  card.addEventListener("pointercancel", () => { if (drag) { drag = null; settle(); } });
  card.addEventListener("pointerleave", (e) => { if (!drag && e.pointerType === "mouse") settle(); });

  /* ---------- links: ?hoodie=folk-white opens one hoodie, ?lang=ku opens in Kurdish ---------- */
  function changeUrl(edit) {
    try { const u = new URL(location.href); edit(u); history.replaceState(null, "", u); } catch { /* not allowed here */ }
  }
  function rememberInUrl() { changeUrl((u) => { u.searchParams.set("hoodie", keyNow()); u.hash = ""; }); }
  (() => {
    const want = new URLSearchParams(location.search).get("hoodie");
    const v = VARIANTS.find((x) => x.key === want || x.p.id === want);
    if (v) { state.pi = v.pi; state.ci = v.ci; }
  })();

  /* ---------- save button with stitched burst ---------- */
  function burst(btn) {
    if (calm) return;
    const heart = $(".heart", btn);
    heart.animate([{ transform: "scale(1)" }, { transform: "scale(1.5)" }, { transform: "scale(.85)" }, { transform: "scale(1)" }], { duration: 560, easing: "ease-out" });
    const r = heart.getBoundingClientRect(), layer = document.createElement("div");
    layer.style.cssText = `position:fixed;z-index:50;pointer-events:none;width:0;height:0;left:${r.left + r.width / 2}px;top:${r.top + r.height / 2}px`;
    document.body.append(layer);
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("span"); s.className = "spark"; layer.append(s);
      const a = i * 36;
      s.animate([{ transform: `rotate(${a}deg) translateX(12px) scaleX(.3)`, opacity: 1 }, { transform: `rotate(${a}deg) translateX(40px) scaleX(1)`, opacity: 0 }], { duration: 650, easing: EASE, fill: "forwards" });
    }
    setTimeout(() => layer.remove(), 720);
  }
  function toggleSave(key, btn) {
    const add = !saved.has(key);
    if (add) saved.add(key); else saved.delete(key);
    keepSaved(); markSaved();
    if (add) burst(btn);
    toast(t(add ? "toastSaved" : "toastRemoved"));
    if (filter === "saved") applyFilter("saved");
  }
  $("#saveBtn").addEventListener("click", (e) => toggleSave(keyNow(), e.currentTarget));

  /* =====================================================================
     HOODIE THAT TURNS AS YOU SCROLL
     ===================================================================== */
  const turn = $("#turn"), pin = $("#turnPin"), turnCard = $("#turnCard");
  const turnReveal = $("#turnReveal"), turnNeedle = $("#turnNeedle");
  const featured = VARIANTS.find((v) => v.p.id === SHOP.featured) || VARIANTS[0];
  $("#turnFront").src = featured.c.front;
  $("#turnBack").src = featured.c.back;
  $("#turnGo").addEventListener("click", () => openInStage(featured, turnAt > .5 ? "back" : "front"));

  function drawTurn() {
    const p = tr(featured.p), c = colorName(featured.c).toLowerCase();
    $("#turnName").textContent = p.name;
    $("#turnNoteFront").textContent = p.frontNote;
    $("#turnNoteBack").textContent = p.backNote;
    $("#turnFront").alt = t("altFront", { name: p.name, color: c, note: p.frontNote });
    $("#turnBack").alt = t("altBack", { name: p.name, color: c, note: p.backNote });
  }

  let turnAt = 0, turnSeen = false, turnFrame = 0;
  const part = (p, a, b) => smooth(clamp01((p - a) / (b - a)));
  function paintTurn(p) {
    const lift = Math.sin(part(p, .26, .74) * Math.PI);
    const angle = -28 + 28 * part(p, 0, .2) + 180 * part(p, .26, .74) + 24 * part(p, .82, 1);
    turnCard.style.transform = `translateY(${-lift * 12}px) scale(${.88 + .12 * part(p, 0, .2) + lift * .07}) rotateY(${angle}deg)`;
    turnReveal.setAttribute("stroke-dashoffset", String(100 - p * 100));
    turnNeedle.setAttribute("transform", `rotate(${p * 360} 200 200)`);
    const b = part(p, .4, .6);
    $("#wordFront").style.transform = `translateY(${-115 * b}%)`;
    $("#wordBack").style.transform = `translateY(${115 * (1 - b)}%)`;
    /* one caption leaves completely before the other arrives */
    $("#turnNoteFront").style.opacity = 1 - part(p, .36, .48);
    $("#turnNoteBack").style.opacity = part(p, .52, .64);
    pin.style.setProperty("--p", p.toFixed(4));
  }
  /* follows the scroll with a little delay, so it feels soft, and rests when nothing moves */
  function runTurn() {
    const r = turn.getBoundingClientRect();
    const goal = clamp01(-r.top / Math.max(1, r.height - pin.offsetHeight));
    turnAt += (goal - turnAt) * .16;
    if (Math.abs(goal - turnAt) < .0006) turnAt = goal;
    paintTurn(turnAt);
    turnFrame = turnSeen && turnAt !== goal ? requestAnimationFrame(runTurn) : 0;
  }
  const wakeTurn = () => { if (!calm && turnSeen && !turnFrame) turnFrame = requestAnimationFrame(runTurn); };

  /* =====================================================================
     CROSS-STITCH BORDERS
     ===================================================================== */
  const ROWS = 13, REPEAT = 20;
  const TONES = {
    paper: { a: "#b3322b", b: "#2b3149", c: "#a8945f" },
    navy: { a: "#d95345", b: "#f1eee8", c: "#c9b88f" },
  };
  /* which thread goes in this square: diamonds, small diamonds between them, edges */
  function stitchColor(col, row, tone) {
    const dx = Math.abs((((col % REPEAT) + REPEAT) % REPEAT) - REPEAT / 2), dy = Math.abs(row - 6);
    const big = dx + dy, small = REPEAT / 2 - dx + dy;
    if (dy === 6) return dx % 2 === 0 ? tone.c : null;
    if (big === 5) return tone.a;
    if (big === 3) return tone.b;
    if (big <= 1) return tone.a;
    if (small === 3) return tone.b;
    if (small === 1) return tone.a;
    if (small === 0) return tone.c;
    if (dy === 4 && small === 4) return tone.c;
    return null;
  }

  const weaves = $$(".weave").map((box) => {
    const canvas = $("canvas", box), ctx = canvas.getContext("2d"), needle = $(".weave__needle", box);
    const tone = TONES[box.dataset.tone] || TONES.paper;
    let width = 0, cell = 6, cols = 0, drawn = 0, started = false, job = 0;

    function setup() {
      width = box.clientWidth;
      cell = width < 720 ? 6 : 8;
      cols = Math.ceil(width / cell);
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round((ROWS * cell + 12) * dpr);
      canvas.style.height = `${ROWS * cell + 12}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.lineCap = "round";
      ctx.lineWidth = cell * .3;
      drawn = 0;
    }
    function upTo(n) {
      const mid = Math.floor(cols / 2), gap = cell * .2;
      for (; drawn < Math.min(n, cols); drawn++) {
        const x = side() < 0 ? width - (drawn + 1) * cell : drawn * cell;
        for (let r = 0; r < ROWS; r++) {
          const thread = stitchColor(drawn - mid + REPEAT / 2, r, tone);
          if (!thread) continue;
          const y = 6 + r * cell;
          ctx.strokeStyle = thread;
          ctx.globalAlpha = .72;
          ctx.beginPath(); ctx.moveTo(x + gap, y + gap); ctx.lineTo(x + cell - gap, y + cell - gap); ctx.stroke();
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.moveTo(x + gap, y + cell - gap); ctx.lineTo(x + cell - gap, y + gap); ctx.stroke();
        }
      }
    }
    function sew() {
      if (started) return;
      started = true;
      if (calm) { upTo(cols); return; }
      const me = ++job, middle = 6 + ROWS * cell / 2 - 7;
      box.classList.add("is-sewing");
      tween(2600, (p) => {
        if (me !== job) return false;
        const at = p * (cols + 12);
        upTo(Math.floor(at));
        const x = at * cell;
        needle.style.transform = side() < 0
          ? `translate(${width - x - 60}px, ${middle + Math.sin(at * .55) * cell * 4}px) rotate(${-Math.cos(at * .55) * 24}deg) scaleX(-1)`
          : `translate(${x}px, ${middle + Math.sin(at * .55) * cell * 4}px) rotate(${Math.cos(at * .55) * 24}deg)`;
      }, () => box.classList.remove("is-sewing"));
    }
    function redraw(force) {
      if (!force && box.clientWidth === width) return;
      job++;
      box.classList.remove("is-sewing");
      setup();
      if (started) upTo(cols);
    }
    setup();
    return { box, sew, redraw };
  });

  /* =====================================================================
     COLLECTION
     ===================================================================== */
  const grid = $("#grid");
  grid.innerHTML = VARIANTS.map((v, i) => `<article class="card reveal" data-key="${esc(v.key)}" data-color="${esc(v.c.id)}" style="--d:${i % 2}"><div class="card__in">
      <button class="card__view" type="button">
        <span class="card__pic"><span class="flip${firstSide(v.p) === "back" ? " is-back" : ""}" style="display:block">
          <span class="flip__face"><img src="${esc(v.c.front)}" width="800" height="1000" alt="" loading="lazy"></span>
          <span class="flip__face flip__face--back"><img src="${esc(v.c.back)}" width="800" height="1000" alt="" loading="lazy"></span>
        </span></span>
        <span class="card__name"></span><span class="card__meta"></span><span class="card__price"></span>
      </button>
      <div class="card__tools">
        <button class="icon-btn card__save" type="button" aria-pressed="false"><svg class="ico heart"><use href="#i-heart"/></svg></button>
        <button class="icon-btn card__flip" type="button"><svg class="ico"><use href="#i-flip"/></svg></button>
      </div>
    </div></article>`).join("");

  function labelCards() {
    $$(".card", grid).forEach((el) => {
      const v = VARIANTS.find((x) => x.key === el.dataset.key);
      const name = tr(v.p).name, c = colorName(v.c), price = money(v.p.price);
      $(".card__name", el).textContent = name;
      $(".card__meta", el).textContent = c;
      $(".card__price", el).textContent = price;
      const words = { name, color: c.toLowerCase(), price };
      $(".card__view", el).setAttribute("aria-label", t("viewLabel", words));
      $(".card__save", el).setAttribute("aria-label", t("saveLabel", words));
      $(".card__flip", el).setAttribute("aria-label", t("turnLabel", words));
    });
  }

  function turnOver(el) {
    $(".flip", el).classList.toggle("is-back");
    $(".card__flip", el).classList.toggle("is-on");
    sweep($(".flip", el));
  }
  grid.addEventListener("click", (e) => {
    const el = e.target.closest(".card"); if (!el) return;
    el.dataset.touched = "1";
    if (e.target.closest(".card__flip")) return turnOver(el);
    if (e.target.closest(".card__save")) return toggleSave(el.dataset.key, e.target.closest(".card__save"));
    if (e.target.closest(".card__view")) openInStage(VARIANTS.find((x) => x.key === el.dataset.key), $(".flip", el).classList.contains("is-back") ? "back" : "front");
  });

  let filter = "all";
  function movePill() {
    const b = $('#filters button[aria-pressed="true"]'), pill = $("#filterPill");
    pill.style.width = `${b.offsetWidth}px`;
    pill.style.height = `${b.offsetHeight}px`;
    pill.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
  }
  const labelEmpty = () => { $("#empty").textContent = t(filter === "saved" ? "emptySaved" : "emptyColor"); };
  function applyFilter(name) {
    filter = name;
    $$("#filters button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.filter === name)));
    movePill();
    const cards = $$(".card", grid);
    const before = new Map(cards.filter((c) => !c.hidden).map((c) => [c, c.getBoundingClientRect()]));
    cards.forEach((c) => {
      c.hidden = !(name === "all" || (name === "saved" ? saved.has(c.dataset.key) : c.dataset.color === name));
      if (!c.hidden) c.classList.add("in");
    });
    const shown = cards.filter((c) => !c.hidden);
    $("#empty").hidden = shown.length > 0;
    labelEmpty();
    if (calm) return;
    shown.forEach((c, i) => {
      const a = before.get(c), b = c.getBoundingClientRect();
      c.animate(a
        ? [{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)` }, { transform: "none" }]
        : [{ transform: "scale(.86)", opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 620, delay: a ? 0 : i * 45, easing: EASE, fill: "backwards" });
    });
  }
  $("#filters").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) applyFilter(b.dataset.filter); });

  /* =====================================================================
     ORDER SHEET
     ===================================================================== */
  const sheet = $("#sheet"), msg = $("#sheetMsg"), note = $("#sheetNote"), noteText = $("#sheetNoteText");

  function openSheet() {
    const p = tr(product()), c = colorName(color()), price = money(product().price);
    $("#sheetImg").src = color()[firstSide(product())];
    $("#sheetName").textContent = p.name;
    $("#sheetMeta").textContent = t("orderMeta", { color: c, size: state.size });
    $("#sheetPrice").textContent = price;
    msg.value = t("message", { name: p.name, color: c, size: state.size, price });
    noteText.textContent = t("noteStart");
    note.classList.remove("is-copied");
    root.classList.add("is-locked");
    sheet.showModal();
    /* always tall enough to show the whole message, including the price */
    msg.style.height = "auto";
    msg.style.height = `${msg.scrollHeight + 4}px`;
  }
  let closing = false;
  async function closeSheet() {
    if (!sheet.open || closing) return;
    closing = true;
    sheet.classList.add("is-closing");
    if (!calm) await wait(280);
    sheet.close();
  }
  sheet.addEventListener("close", () => { closing = false; sheet.classList.remove("is-closing"); root.classList.remove("is-locked"); });
  sheet.addEventListener("cancel", (e) => { e.preventDefault(); closeSheet(); });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
  $("#sheetClose").addEventListener("click", closeSheet);
  $$(".js-order").forEach((b) => b.addEventListener("click", openSheet));

  /* Copy happens first, inside the same tap that opens Instagram */
  $("#sheetGo").addEventListener("click", () => {
    let ok = false;
    msg.focus({ preventScroll: true });
    msg.setSelectionRange(0, msg.value.length);
    try { ok = document.execCommand("copy"); } catch { /* try the newer way below */ }
    const done = () => { noteText.textContent = t("noteCopied"); note.classList.add("is-copied"); };
    const failed = () => { noteText.textContent = t("noteFailed"); note.classList.remove("is-copied"); };
    if (ok) done();
    else if (navigator.clipboard) navigator.clipboard.writeText(msg.value).then(done, failed);
    else failed();
  });

  /* =====================================================================
     MENU, HEADER, SCROLL
     ===================================================================== */
  const menu = $("#menu"), burger = $("#burger"), head = $("#head"), bar = $("#bar");
  const menuOpen = () => root.classList.contains("is-menu");
  const labelMenu = () => burger.setAttribute("aria-label", t(menuOpen() ? "menuClose" : "menuOpen"));
  function setMenu(open) {
    root.classList.toggle("is-menu", open);
    root.classList.toggle("is-locked", open);
    menu.inert = !open;
    $("#top").inert = open;
    $("#foot").inert = open;
    burger.setAttribute("aria-expanded", String(open));
    labelMenu();
    updateBar();
  }
  burger.addEventListener("click", () => setMenu(!menuOpen()));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && menuOpen()) { setMenu(false); burger.focus(); } });
  matchMedia("(min-width: 1080px)").addEventListener("change", (e) => { if (e.matches && menuOpen()) setMenu(false); });

  let pastActions = false, footSeen = false, turnPinned = false;
  function updateBar() {
    const on = pastActions && !footSeen && !turnPinned && !menuOpen();
    bar.classList.toggle("is-on", on);
    bar.inert = !on;
  }

  /* the band runs faster while the page is moving, then calms down */
  let rush = 1, rushing = false;
  function runBand() {
    rush += (1 - rush) * .06;
    if (rush < 1.02) rush = 1;
    track.getAnimations().forEach((a) => { a.playbackRate = rush; });
    if (rush > 1) requestAnimationFrame(runBand); else rushing = false;
  }

  const steps = $("#steps"), thread = $("#scrollThread"), threadNeedle = $("#scrollNeedle"), stageThread = $("#stageThread");
  let lastY = scrollY, lastFrameY = scrollY, ticking = false;
  function onScroll() {
    ticking = false;
    const y = Math.max(0, scrollY), max = root.scrollHeight - innerHeight;
    const done = max > 0 ? Math.min(1, y / max) : 0;
    thread.style.setProperty("--p", `${done * 100}%`);
    threadNeedle.style.transform = `translateX(${done * (head.clientWidth - 30) * side()}px)`;
    head.classList.toggle("is-solid", y > 12);
    if (Math.abs(y - lastY) > 6) { head.classList.toggle("is-hidden", y > lastY && y > 140); lastY = y; }

    /* measured here, so the order bar is also right after a jump to another section */
    const past = $("#actions").getBoundingClientRect().bottom < 0;
    if (past !== pastActions) { pastActions = past; updateBar(); }

    const r = steps.getBoundingClientRect();
    const sewn = (innerHeight * .82 - r.top) / Math.max(r.height, innerHeight * .38);
    steps.style.setProperty("--sewn", `${calm ? 100 : clamp01(sewn) * 100}%`);

    if (!calm) {
      if (y < innerHeight * 1.6) {
        /* the photo leans back and the thread drifts as the first screen scrolls away */
        const away = clamp01(y / innerHeight);
        view.style.transform = away ? `perspective(1200px) rotateX(${away * 12}deg) scale(${1 - away * .05})` : "";
        stageThread.style.transform = `translateY(${y * -.14}px)`;
      }
      rush = Math.max(rush, Math.min(6, 1 + Math.abs(y - lastFrameY) / 9));
      if (!rushing && rush > 1.05) { rushing = true; requestAnimationFrame(runBand); }
      wakeTurn();
    }
    lastFrameY = y;
  }
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });

  function fitAll(force = false) {
    markSize();
    movePill();
    weaves.forEach((w) => w.redraw(force));
    onScroll();
  }
  addEventListener("resize", () => fitAll());
  if (document.fonts) document.fonts.ready.then(() => fitAll());

  /* a stitched ring opens where a finger touches a button */
  if (!calm) addEventListener("pointerdown", (e) => {
    if (!(e.target instanceof Element) || !e.target.closest(".btn, .icon-btn, .lang, .filters button, .seg button, .sizes button, .rail button")) return;
    const ring = document.createElement("span");
    ring.className = "tap";
    ring.style.left = `${e.clientX}px`;
    ring.style.top = `${e.clientY}px`;
    (sheet.open ? sheet : document.body).append(ring);
    const a = ring.animate(
      [{ transform: "translate(-50%, -50%) scale(.15)", opacity: 1 }, { transform: "translate(-50%, -50%) scale(1) rotate(70deg)", opacity: 0 }],
      { duration: 620, easing: EASE });
    a.onfinish = a.oncancel = () => ring.remove();
  }, { passive: true });

  function startObservers() {
    const io = new IntersectionObserver((list) => list.forEach((en) => {
      if (!en.isIntersecting) return;
      /* items in the sideways strip appear together, so people see that it scrolls */
      const group = en.target.classList.contains("detail") ? $$(".detail") : [en.target];
      group.forEach((el) => { el.classList.add("in"); io.unobserve(el); });
    }), { threshold: .12, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach((el) => io.observe(el));
    io.observe($("#footLogo"));

    const sewing = new IntersectionObserver((list) => list.forEach((en) => {
      if (!en.isIntersecting) return;
      sewing.unobserve(en.target);
      weaves.find((w) => w.box === en.target).sew();
    }), { threshold: .4 });
    weaves.forEach((w) => sewing.observe(w.box));

    new IntersectionObserver(([en]) => { turnSeen = en.isIntersecting; wakeTurn(); }, { rootMargin: "10% 0px" }).observe(turn);
    /* the order bar steps aside while the turning hoodie fills the screen */
    new IntersectionObserver(([en]) => { turnPinned = en.isIntersecting; updateBar(); }, { rootMargin: "-45% 0px" }).observe(turn);
    new IntersectionObserver(([en]) => { footSeen = en.isIntersecting; updateBar(); }).observe($("#foot"));

    /* each card turns around once by itself, so people learn it has two sides */
    if (!calm) {
      const peek = new IntersectionObserver((list) => list.forEach((en) => {
        if (!en.isIntersecting) return;
        peek.unobserve(en.target);
        const el = en.target, mine = () => !el.dataset.touched;
        setTimeout(() => {
          if (!mine()) return;
          turnOver(el);
          setTimeout(() => { if (mine()) turnOver(el); }, 1900);
        }, 1100 + Math.random() * 500);
      }), { threshold: .75 });
      $$(".card").forEach((c) => peek.observe(c));
    }
  }

  /* =====================================================================
     CHANGE LANGUAGE
     ===================================================================== */
  function drawAllText() {
    drawWords(); drawTitle(); drawText(); drawPrice(); drawColors(); drawBar();
    labelRail(); labelImages(); labelCards(); labelEmpty(); labelMenu(); drawTurn(); markSaved();
  }

  /* keeps the visitor at the same place when the new text is longer or shorter */
  function holdPlace() {
    const el = $$("main > section, #foot").find((s) => s.getBoundingClientRect().bottom > innerHeight * .4);
    if (!el || scrollY < 4) return () => {};
    const a = el.getBoundingClientRect(), into = a.height ? -a.top / a.height : 0;
    return () => {
      const b = el.getBoundingClientRect();
      scrollBy({ top: b.top + into * b.height, behavior: "instant" });
    };
  }
  function setLang(next) {
    const back = holdPlace();
    lang = next;
    try { localStorage.setItem(LANG_STORE, next); } catch { /* storage is off */ }
    changeUrl((u) => u.searchParams.delete("lang"));
    drawAllText();
    back();
    fitAll(true);
    markRail();
  }

  let switching = false;
  $("#langBtn").addEventListener("click", async () => {
    if (switching) return;
    const next = lang === "en" ? "ku" : "en";
    if (calm) { setLang(next); return; }
    switching = true;
    const wipe = $("#wipe"), word = $("#wipeWord");
    /* the curtain travels in the reading direction of the new language */
    const [start, end] = next === "ku" ? ["inset(0 0 0 100%)", "inset(0 100% 0 0)"] : ["inset(0 100% 0 0)", "inset(0 0 0 100%)"];
    const open = "inset(0 0 0 0)";
    word.textContent = LANGS[next].label;
    word.lang = LANGS[next].code;
    wipe.classList.add("is-on");
    try {
      await wipe.animate([{ clipPath: start }, { clipPath: open }], { duration: 560, easing: EASE_IO, fill: "forwards" }).finished;
      setLang(next);
      await wait(760);
      animateTitle(260);
      sewFrame();
      await wipe.animate([{ clipPath: open }, { clipPath: end }], { duration: 680, easing: EASE_IO, fill: "forwards" }).finished;
    } finally {
      wipe.classList.remove("is-on");
      wipe.getAnimations().forEach((a) => a.cancel());
      switching = false;
    }
  });

  /* =====================================================================
     FIRST DRAW + LOADING SCREEN
     ===================================================================== */
  drawSizes(); drawRail(); drawAllText();
  setImages(); setView(firstSide(product()), false);
  markRail(false); markSize(); movePill();
  weaves.forEach((w) => w.redraw(true));
  if (!calm) paintTurn(0);
  onScroll();

  function loadImage(src) {
    return new Promise((done) => {
      const im = new Image();
      im.onload = im.onerror = done;
      im.src = src;
    });
  }

  (function runLoader() {
    const MIN = calm ? 300 : 2700;   // time for the logo to finish drawing
    const MAX = 6000;                // never keep people waiting longer than this
    const pct = $("#loaderPct"), ring = $("#hoopReveal"), needle = $("#needle"), loader = $("#loader");
    const all = VARIANTS.flatMap((v) => [v.c.front, v.c.back]);
    let loaded = 0, shown = 0, over = false;
    all.forEach((src) => loadImage(src).then(() => { loaded++; }));
    const start = performance.now();

    const timer = setInterval(() => {
      const time = performance.now() - start;
      const ready = time >= MAX || (time >= MIN && loaded >= all.length);
      const goal = ready ? 1 : Math.min(time / MIN, .15 + .83 * (loaded / all.length), .98);
      shown += (goal - shown) * (ready ? .25 : .12);
      if (ready && shown > .992) shown = 1;
      pct.textContent = Math.round(shown * 100);
      ring.setAttribute("stroke-dashoffset", String(100 - shown * 100));
      needle.setAttribute("transform", `rotate(${shown * 360} 200 200)`);
      if (shown === 1 && !over) { over = true; clearInterval(timer); setTimeout(finish, calm ? 0 : 260); }
    }, 16);

    function finish() {
      loader.classList.add("is-done");
      root.classList.remove("is-loading");
      setTimeout(() => {
        root.classList.add("is-ready");
        animateTitle(250);
        startObservers();
        fitAll();
        if (location.hash.length > 1) { const el = document.getElementById(location.hash.slice(1)); if (el) el.scrollIntoView(); }
      }, calm ? 0 : 380);
      setTimeout(sewFrame, calm ? 0 : 1300);
      setTimeout(() => loader.remove(), calm ? 50 : 1300);
      if (!calm) setTimeout(() => {
        if (drag || run) return;
        card.animate([{ transform: "none" }, { transform: `rotateY(${-26 * side()}deg)`, offset: .45 }, { transform: "none" }], { duration: 1500, easing: "ease-in-out" });
      }, 2900);
    }
  })();
})();
