/* Rumbo · versión web con mapa real (Leaflet) y GPS del navegador */
(() => {
"use strict";
const CFG = window.RUMBO_CONFIG;
const $ = id => document.getElementById(id);

/* ---------- Categorías e iconos ---------- */
const ICONS = {
  historia:   "M4 20h16M5.5 17h13M7 10v7M10.3 10v7M13.7 10v7M17 10v7M3.5 10 12 4l8.5 6z",
  gastronomia:"M7 3v8M5 3v4.5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2.2 1.6-3 4.5-3 8h3",
  curiosos:   "M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.8 10.6c.7.7 1.3 1.6 1.3 2.4h5c0-.8.6-1.7 1.3-2.4A6 6 0 0 0 12 3z",
  fauna:      "M5 19c0-8 6-14 14-14 0 8-6 14-14 14zM5 19l7.5-7.5",
  geografia:  "M2.5 19.5 9 8.5l4 6.2 2.2-3.2 6.3 8z",
  sociologia: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M16 5.3a3 3 0 0 1 0 5.4M18 14.2c1.8.8 3 2.8 3 5.8",
  leyendas:   "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"
};
const CATS = [
  {id:"historia",name:"Historia"},{id:"gastronomia",name:"Gastronomía"},{id:"curiosos",name:"Datos curiosos"},
  {id:"fauna",name:"Fauna y flora"},{id:"geografia",name:"Geografía"},{id:"sociologia",name:"Sociología"},{id:"leyendas",name:"Leyendas urbanas"}
];
const CAT = Object.fromEntries(CATS.map(c => [c.id, c]));
const icoSvg = (id, s = 12) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[id]}"/></svg>`;
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

const TOWNS = [
  ["Granada",37.1773,-3.5986],["Albolote",37.2300,-3.6560],["Iznalloz",37.3930,-3.5270],["Campillo de Arenas",37.5560,-3.6340],
  ["Jaén",37.7796,-3.7849],["Mengíbar",37.9690,-3.8090],["Bailén",38.0950,-3.7770],["La Carolina",38.2760,-3.6160],
  ["Santa Elena",38.3420,-3.5380],["Almuradiel",38.5110,-3.4960],["Santa Cruz de Mudela",38.6430,-3.4650],["Valdepeñas",38.7620,-3.3850],
  ["Manzanares",38.9990,-3.3700],["Villarta de San Juan",39.2380,-3.4270],["Puerto Lápice",39.3250,-3.4800],["Madridejos",39.4680,-3.5320],
  ["Tembleque",39.6950,-3.5040],["La Guardia",39.7900,-3.4770],["Ocaña",39.9570,-3.4990],["Aranjuez",40.0330,-3.6020],
  ["Valdemoro",40.1900,-3.6750],["Úbeda",38.0130,-3.3700],["Baeza",37.9930,-3.4700],["Linares",38.0950,-3.6360],["Andújar",38.0390,-4.0510],["Ciudad Real",38.9850,-3.9270],["Daimiel",39.0700,-3.6130],["Consuegra",39.4620,-3.6080],["Alcázar de San Juan",39.3900,-3.2080],["Toledo",39.8628,-4.0273],["Alcalá la Real",37.4600,-3.9230],["Guadix",37.3000,-3.1360],["Martos",37.7200,-3.9700],["Pinto",40.2410,-3.6990],["Getafe",40.3050,-3.7320],["Madrid",40.4168,-3.7038]
];

/* ---------- Proyección local en km (válida para esta zona) ---------- */
const LAT0 = 38.8, LON0 = -3.6, KX = 111.32 * Math.cos(LAT0 * Math.PI / 180), KY = 110.57;
const proj = (la, lo) => [(lo - LON0) * KX, (LAT0 - la) * KY];

function smooth(pts, n = 8) { // Catmull-Rom sobre [lat,lon]
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(i + 2, pts.length - 1)];
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map(j => .5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/* ---------- Estado ---------- */
const DEMO = location.hash === "#demo";   // simulación solo para pruebas: añade #demo a la dirección
document.body.classList.toggle("demo", DEMO);
if (DEMO) document.getElementById("tag").textContent = "Demo";
const S = {
  mode: DEMO ? "sim" : "gps", km: 0, playing: false, speed: 60, follow: true, active: null,
  seen: new Set(), on: new Set(CATS.map(c => c.id)), tab: "next", autoPause: false,
  gps: null, onRoute: true, tripStart: Date.now()
};
const store = {
  get(k, d) { try { const v = localStorage.getItem("rumbo-" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem("rumbo-" + k, JSON.stringify(v)); } catch (e) {} }
};
{ const f = store.get("filters", null); if (Array.isArray(f) && f.length) S.on = new Set(f.filter(c => CAT[c])); }

let R = null;        // ruta: {ll, xy, cum, F, total, minutes}
let POIS = [];
let map, tiles, lines = {}, carMarker, accCircle, groups = {}, markers = new Map();

/* ---------- Carga de datos y ruta ---------- */
async function loadJSON(url) { const r = await fetch(url); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); }

async function fetchRoute() {
  const o = CFG.origen, d = CFG.destino;
  const url = CFG.routingUrl.replace("{lon1}", o.lon).replace("{lat1}", o.lat).replace("{lon2}", d.lon).replace("{lat2}", d.lat);
  const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), CFG.routingTimeoutMs);
  try {
    const r = await fetch(url, { signal: ctl.signal });
    const j = await r.json();
    if (j.code !== "Ok" || !j.routes || !j.routes.length) throw new Error("sin ruta");
    const rt = j.routes[0];
    return { ll: rt.geometry.coordinates.map(([lo, la]) => [la, lo]), km: rt.distance / 1000, min: null, src: "osrm" };
  } finally { clearTimeout(t); }
}

function buildRoute({ ll, km, min, src }) {
  const xy = ll.map(([la, lo]) => proj(la, lo));
  const cum = [0];
  for (let i = 1; i < xy.length; i++) cum.push(cum[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const geo = cum[cum.length - 1];
  const total = km || geo;
  // perfil de velocidad, escalado a la duración real de la ruta
  const raw = k => k < 6 || k > total - 12 ? 50 : (k > total - 30 ? 90 : (k > 118 && k < 142 ? 90 : 110));
  const STEP = 0.5, tt = [0];
  for (let k = STEP; k <= total + STEP; k += STEP) tt.push(tt[tt.length - 1] + STEP / raw(k - STEP / 2) * 60);
  const rawTotal = tt[Math.min(tt.length - 1, Math.round(total / STEP))];
  const scale = min ? min / rawTotal : 1;
  const minutes = k => { const i = Math.min(tt.length - 2, Math.max(0, Math.floor(k / STEP))); const f = (k - i * STEP) / STEP; return (tt[i] + (tt[i + 1] - tt[i]) * f) * scale; };
  return { ll, xy, cum, F: total / geo, total, minutes, speed: k => Math.round(raw(k) / scale), src, totalMin: minutes(total) };
}

function pointAt(km) {
  const g = Math.max(0, Math.min(R.cum[R.cum.length - 1], km / R.F));
  let lo = 0, hi = R.cum.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.cum[m] <= g) lo = m; else hi = m; }
  const t = (g - R.cum[lo]) / ((R.cum[hi] - R.cum[lo]) || 1), a = R.ll[lo], b = R.ll[hi], ax = R.xy[lo], bx = R.xy[hi];
  return { ll: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], ang: Math.atan2(bx[1] - ax[1], bx[0] - ax[0]), i: lo };
}

function snap(x, y) { // punto más cercano de la ruta: {km, off (km)}
  let best = 1e9, bk = 0;
  for (let i = 0; i < R.xy.length - 1; i++) {
    const a = R.xy[i], b = R.xy[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy;
    let t = L ? ((x - a[0]) * dx + (y - a[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y);
    if (d < best) { best = d; bk = (R.cum[i] + Math.sqrt(L) * t) * R.F; }
  }
  return { km: bk, off: best };
}

/* ---------- Formatos ---------- */
const fmtClock = ms => new Date(ms).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
const fmtDur = m => { m = Math.round(m); const h = Math.floor(m / 60); return h ? `${h} h ${String(m % 60).padStart(2, "0")}` : `${m}`; };
const pkLabel = km => km < CFG.a44FinKm ? `A-44 · km ${Math.round(km)}` : `A-4 · PK ${Math.max(0, Math.round(R.total - km))}`;

/* ---------- Colores desde CSS ---------- */
let C = {};
const isDark = () => { const t = document.documentElement.dataset.theme; return t ? t === "dark" : matchMedia("(prefers-color-scheme: dark)").matches; };
function readColors() {
  const cs = getComputedStyle(document.documentElement), g = n => cs.getPropertyValue(n).trim();
  C = { accent: g("--accent"), casing: g("--route-casing"), done: g("--route-done") };
  if (!map) return;
  if (lines.casing) { lines.casing.setStyle({ color: C.casing }); lines.todo.setStyle({ color: C.accent }); lines.done.setStyle({ color: C.done }); }
  if (accCircle) accCircle.setStyle({ color: C.accent, fillColor: C.accent });
}

/* ---------- Mapa ---------- */
function initMap() {
  map = L.map("map", { zoomControl: false, attributionControl: true, zoomSnap: 0.5, zoomDelta: 1, wheelPxPerZoomLevel: 90, bounceAtZoomLimits: false });
  tiles = L.tileLayer(CFG.tiles.url, { attribution: CFG.tiles.attribution, maxZoom: CFG.tiles.maxZoom, className: "tiles" }).addTo(map);
  readColors();
  lines.casing = L.polyline(R.ll, { color: C.casing, weight: 11, opacity: 1, interactive: false }).addTo(map);
  lines.todo = L.polyline(R.ll, { color: C.accent, weight: 6, opacity: 1, interactive: false }).addTo(map);
  lines.done = L.polyline([], { color: C.done, weight: 6, opacity: 1, interactive: false }).addTo(map);

  CATS.forEach(c => { groups[c.id] = L.layerGroup(); if (S.on.has(c.id)) groups[c.id].addTo(map); });
  POIS.forEach(p => {
    const m = L.marker([p.lat, p.lon], {
      icon: L.divIcon({ className: "poi-icon", html: `<div class="poi-pin" style="--cc:var(--c-${p.categoria})">${icoSvg(p.categoria, 14)}</div>`, iconSize: [28, 28], iconAnchor: [14, 14] }),
      title: p.titulo, alt: p.titulo, keyboard: true, riseOnHover: true
    });
    m.bindPopup(() => popContent(p), { className: "poi-pop", maxWidth: 340, minWidth: 220, autoPanPaddingTopLeft: [16, 70], autoPanPaddingBottomRight: [70, 110], closeButton: false });
    m.on("popupopen", () => { setFollow(false); if (mq.matches && Sheet.state !== "peek") setSheet("peek"); const prev = S.active; S.active = p; if (prev) markerState(prev); markerState(p); card.classList.add("hide"); });
    m.on("popupclose", () => { if (S.active === p) { S.active = null; markerState(p); } stopSpeech(); });
    m.addTo(groups[p.categoria]); markers.set(p.id, m);
  });
  const zClass = () => map.getContainer().classList.toggle("z-far", map.getZoom() < 9.5);
  map.on("zoomend", zClass);

  carMarker = L.marker(R.ll[0], {
    icon: L.divIcon({ className: "", html: `<div class="car" id="car"><div class="car-in"><svg id="carArrow" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2 4.5 20.3l.7.7L12 18l6.8 3 .7-.7z"/></svg></div></div>`, iconSize: [44, 44], iconAnchor: [22, 22] }),
    interactive: false, keyboard: false, zIndexOffset: 1000
  }).addTo(map);

  if (S.mode === "gps") carMarker.setOpacity(0);
  map.setView(R.ll[0], 12); zClass();
  map.on("dragstart", () => { dragging = true; setFollow(false); });
  map.on("dragend", () => { dragging = false; });
  map.on("zoomstart", () => { zooming = true; });
  map.on("zoomend", () => { zooming = false; needRecenter = true; });
  new ResizeObserver(() => map.invalidateSize()).observe($("mapwrap"));
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", readColors);
  new MutationObserver(readColors).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}

function overview() {
  setFollow(false);
  const bottom = mq.matches ? (panel.offsetHeight - Sheet.y) + 20 : $("player").offsetHeight + 40;
  map.fitBounds(lines.casing.getBounds(), { paddingTopLeft: [30, 30], paddingBottomRight: [70, bottom] });
}

let lastSplit = -1, lastSplitT = 0, lastKey = "", needRecenter = true, zooming = false, dragging = false;
function drawCar() {
  if (S.mode === "gps" && !S.gps) return;
  let ll, ang, off = false;
  if (S.mode === "gps" && S.gps && !S.onRoute) { ll = S.gps.ll; ang = S.gps.heading != null ? (S.gps.heading - 90) * Math.PI / 180 : null; off = true; }
  else { const p = pointAt(S.km); ll = p.ll; ang = p.ang;
    const tn = performance.now(); if (p.i !== lastSplit && (tn - lastSplitT > 150 || lastSplit === -1)) { lastSplit = p.i; lastSplitT = tn; lines.done.setLatLngs(R.ll.slice(0, p.i + 1).concat([ll])); lines.todo.setLatLngs([ll].concat(R.ll.slice(p.i + 1))); } }
  const key = ll[0].toFixed(6) + "," + ll[1].toFixed(6) + "," + off + "," + (ang == null ? "" : ang.toFixed(2));
  const moved = key !== lastKey;
  if (moved) {
    lastKey = key; carMarker.setLatLng(ll);
    const el = $("car"); if (el) { el.classList.toggle("off", off); if (ang != null) $("carArrow").style.transform = `rotate(${ang * 180 / Math.PI + 90}deg)`; }
  }
  // seguir la posición solo cuando cambia y nunca durante un zoom o un arrastre
  if (S.follow && (moved || needRecenter) && !zooming && !dragging) {
    needRecenter = false;
    const z = map.getZoom(), shift = !card.classList.contains("hide") ? Math.min(140, map.getSize().y * 0.18) : 0;
    const c = map.unproject(map.project(ll, z).subtract([0, shift]), z);
    if (S.mode === "gps") map.panTo(c, { animate: true, duration: 0.6 }); else map.setView(c, z, { animate: false });
  }
}

/* ---------- Bucle de simulación ---------- */
let last = performance.now(), hudT = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (S.mode === "sim" && S.playing) {
    S.km = Math.min(R.total, S.km + R.speed(S.km) / 3600 * dt * S.speed);
    if (S.km >= R.total) { S.playing = false; setPlayIcon(); wake(); }
    checkTriggers();
  }
  drawCar();
  if (now - hudT > 250) { hudT = now; updateHud(); }
  requestAnimationFrame(frame);
}

/* ---------- Disparadores ---------- */
function checkTriggers() {
  if (S.mode === "gps" && !S.gps) return;
  let cand;
  if (S.mode === "gps" && S.gps && !S.onRoute) {
    const [x, y] = proj(S.gps.ll[0], S.gps.ll[1]);
    cand = POIS.filter(p => S.on.has(p.categoria) && !S.seen.has(p.id) && Math.hypot(p.xy[0] - x, p.xy[1] - y) <= CFG.radioFueraRutaKm);
  } else {
    cand = POIS.filter(p => S.on.has(p.categoria) && !S.seen.has(p.id) && S.km >= p.km - CFG.avisoAntesKm && S.km <= p.km + 25);
  }
  if (!cand.length) return;
  cand.forEach(p => { S.seen.add(p.id); markerState(p); });
  const p = cand[cand.length - 1];
  openCard(p, true);
  if ($("narrate").checked) cand.forEach(q => speak(q, true));
  if (S.autoPause && S.mode === "sim") { S.playing = false; setPlayIcon(); }
  renderList();
}

function markerState(p) {
  const el = markers.get(p.id)?.getElement()?.firstElementChild; if (!el) return;
  el.classList.toggle("seen", S.seen.has(p.id)); el.classList.toggle("active", S.active === p);
}

/* ---------- Ficha y voz ---------- */
const card = $("card"), speakBtn = $("speakBtn");
function distText(p) {
  const ahead = p.km - S.km;
  const a = Math.abs(ahead) < 1.5 ? "Aquí" : (ahead > 0 ? `En ${Math.round(ahead)} km` : `Hace ${Math.round(-ahead)} km`);
  return a + (p.off < 3 ? "" : ` · a ${Math.round(p.off * R.F)} km`);
}
function openCard(p, auto) {
  const prev = S.active; S.active = p; if (prev) markerState(prev); markerState(p);
  card.style.setProperty("--cc", `var(--c-${p.categoria})`);
  $("cardCat").innerHTML = `<span class="ico">${icoSvg(p.categoria, 13)}</span>${CAT[p.categoria].name}`;
  $("cardTitle").textContent = p.titulo; $("cardPlace").textContent = p.lugar; $("cardText").textContent = p.texto;
  $("cardMeta").textContent = distText(p);
  const ph = $("cardPhoto"), wk = $("cardWiki"); ph.hidden = true; ph.innerHTML = ""; wk.hidden = true;
  photoFor(p).then(f => { if (S.active !== p || !f) return; ph.innerHTML = `<img src="${esc(f.src)}" alt="${esc(p.titulo)}">`; ph.hidden = false;
    if (f.page) { wk.href = f.page; wk.hidden = false; } });
  map.closePopup();
  card.classList.remove("hide");
  if (!auto) stopSpeech();
}
function closeCard() { const p = S.active; S.active = null; if (p) markerState(p); card.classList.add("hide"); stopSpeech(); }
$("cardX").onclick = closeCard;
$("locBtn").onclick = () => { if (!S.active) return; setFollow(false); map.setView([S.active.lat, S.active.lon], Math.max(map.getZoom(), 13)); };

const hasTTS = "speechSynthesis" in window;
if (!hasTTS) { speakBtn.hidden = true; $("narrate").closest(".opt").hidden = true; }
function spanishVoice() { return speechSynthesis.getVoices().find(v => /^es[-_]ES/i.test(v.lang)) || speechSynthesis.getVoices().find(v => /^es/i.test(v.lang)); }
function speak(p, queue) {
  if (!hasTTS) return;
  if (!queue) speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(`${CAT[p.categoria].name}. ${p.titulo}. ${p.texto}`);
  u.lang = "es-ES"; const v = spanishVoice(); if (v) u.voice = v;
  u.onend = () => { if (!speechSynthesis.speaking) speakBtn.lastElementChild.textContent = "Escuchar"; };
  speechSynthesis.speak(u); speakBtn.lastElementChild.textContent = "Detener";
}
function stopSpeech() { if (hasTTS) speechSynthesis.cancel(); speakBtn.lastElementChild.textContent = "Escuchar"; }
speakBtn.onclick = () => { if (!S.active) return; if (speechSynthesis.speaking) stopSpeech(); else speak(S.active, false); };

/* ---------- Fotos (Wikipedia / Wikimedia Commons) ---------- */
const WAPI = "https://es.wikipedia.org/w/api.php";
const wq = o => WAPI + "?" + new URLSearchParams({ format: "json", formatversion: "2", origin: "*", prop: "pageimages|info", inprop: "url", piprop: "thumbnail|name", pithumbsize: "640", ...o });
const toPhoto = pg => pg && pg.thumbnail ? { src: pg.thumbnail.source, page: pg.fullurl, file: pg.pageimage ? "https://commons.wikimedia.org/wiki/File:" + encodeURIComponent(pg.pageimage) : pg.fullurl } : null;
let batchP = null;
function wikiBatch() { // una sola petición para todas las fotos
  if (batchP) return batchP;
  const titles = [...new Set(POIS.filter(p => !p.foto && p.wikipedia).map(p => p.wikipedia))].slice(0, 50);
  batchP = fetch(wq({ action: "query", redirects: "1", pilimit: "50", titles: titles.join("|") })).then(r => r.json()).then(j => {
    const q = j.query || {}, map = {};
    (q.normalized || []).forEach(n => map[n.from] = n.to);
    const redir = {}; (q.redirects || []).forEach(n => redir[n.from] = n.to);
    const pages = {}; (q.pages || []).forEach(pg => pages[pg.title] = pg);
    const out = {};
    titles.forEach(t => { let f = map[t] || t; f = redir[f] || f; out[t] = toPhoto(pages[f]); });
    return out;
  }).catch(() => ({}));
  return batchP;
}
const photoCache = new Map();
function photoFor(p) {
  if (photoCache.has(p.id)) return photoCache.get(p.id);
  const pr = (async () => {
    if (p.foto) return { src: p.foto, page: null, file: null };
    const b = await wikiBatch(); if (b[p.wikipedia]) return b[p.wikipedia];
    try { // si el artículo no tiene foto, busca el artículo con foto más cercano
      const j = await (await fetch(wq({ action: "query", generator: "geosearch", ggscoord: `${p.lat}|${p.lon}`, ggsradius: "10000", ggslimit: "10", pilimit: "10" }))).json();
      const pages = ((j.query && j.query.pages) || []).sort((a, b) => (a.index || 0) - (b.index || 0));
      return toPhoto(pages.find(pg => pg.thumbnail));
    } catch (e) { return null; }
  })();
  photoCache.set(p.id, pr); return pr;
}

/* ---------- Mini ficha al tocar un punto ---------- */
function popContent(p) {
  const pop = markers.get(p.id) && markers.get(p.id).getPopup();
  if (pop) pop.options.autoPanPaddingBottomRight = mq.matches ? [16, (panel.offsetHeight - sheetMetrics().peek) + 16] : [70, $("player").offsetHeight + 30];
  const el = document.createElement("div");
  const w = Math.min(300, map.getSize().x - 70);
  el.style.setProperty("--cc", `var(--c-${p.categoria})`);
  el.innerHTML = `<button class="pop-close" type="button" aria-label="Cerrar ficha"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
    <div class="pop-photo loading"></div>
    <div class="pop-body">
      <span class="pop-cat"><span class="ico">${icoSvg(p.categoria, 12)}</span>${CAT[p.categoria].name}</span>
      <h3>${esc(p.titulo)}</h3>
      <div class="pop-place">${esc(p.lugar)} · ${esc(distText(p))}</div>
      <p>${esc(p.texto)}</p>
    </div>
    <div class="pop-actions">
      ${hasTTS ? '<button class="btn" type="button" data-act="speak">Escuchar</button>' : ""}
      <a class="btn" data-act="wiki" target="_blank" rel="noopener" hidden>Wikipedia</a>
    </div>`;
  requestAnimationFrame(() => { const c = el.closest(".leaflet-popup-content"); if (c) c.style.setProperty("--pop-w", w + "px"); });
  el.style.width = w + "px";
  const ph = el.querySelector(".pop-photo"), wk = el.querySelector('[data-act="wiki"]');
  photoFor(p).then(f => {
    ph.classList.remove("loading");
    if (!f) { ph.classList.add("none"); return; }
    ph.innerHTML = `<img src="${esc(f.src)}" alt="${esc(p.titulo)}">` + (f.file ? `<a class="pop-credit" href="${esc(f.file)}" target="_blank" rel="noopener">Foto: Wikimedia</a>` : "");
    ph.querySelector("img").addEventListener("load", () => { const m = markers.get(p.id); if (m && m.isPopupOpen()) m.getPopup().update(); }, { once: true });
    if (f.page) { wk.href = f.page; wk.hidden = false; }
  });
  const closeBtn = el.querySelector(".pop-close");
  L.DomEvent.disableClickPropagation(el);
  L.DomEvent.on(closeBtn, "click", e => { L.DomEvent.stop(e); map.closePopup(); });
  const sb = el.querySelector('[data-act="speak"]');
  if (sb) sb.onclick = () => { if (speechSynthesis.speaking) { stopSpeech(); sb.textContent = "Escuchar"; } else { speak(p, false); sb.textContent = "Detener"; } };
  return el;
}

/* ---------- Panel: filtros y lista ---------- */
const chips = $("chips"), list = $("list");
function renderChips() {
  chips.innerHTML = CATS.map(c => `<button class="chip" type="button" data-c="${c.id}" aria-pressed="${S.on.has(c.id)}" style="--cc:var(--c-${c.id})"><span class="ico">${icoSvg(c.id, 11)}</span>${c.name}<span class="n">${POIS.filter(p => p.categoria === c.id).length}</span></button>`).join("");
}
function applyFilters() {
  CATS.forEach(c => { if (S.on.has(c.id)) groups[c.id].addTo(map); else groups[c.id].remove(); });
  if (S.active && !S.on.has(S.active.categoria)) closeCard();
  store.set("filters", [...S.on]); renderChips(); renderList();
  setTimeout(() => POIS.forEach(markerState), 0);
}
chips.onclick = e => { const b = e.target.closest(".chip"); if (!b) return; const c = b.dataset.c; S.on.has(c) ? S.on.delete(c) : S.on.add(c); applyFilters(); };
$("allBtn").onclick = () => { S.on = new Set(CATS.map(c => c.id)); applyFilters(); };

function renderList() {
  const vis = POIS.filter(p => S.on.has(p.categoria));
  const arr = S.tab === "next" ? vis.filter(p => !S.seen.has(p.id) && p.km > S.km - CFG.avisoAntesKm) : vis.filter(p => S.seen.has(p.id)).reverse();
  $("seenN").textContent = vis.filter(p => S.seen.has(p.id)).length;
  if (!arr.length) { list.innerHTML = `<li class="empty">${S.tab === "next" ? "No quedan puntos por delante con estos filtros." : "Aún no has descubierto ningún punto. Pulsa ▶ o activa «Mi ubicación»."}</li>`; return; }
  list.innerHTML = arr.slice(0, S.tab === "next" ? 15 : 80).map(p => {
    const ahead = p.km - S.km;
    const d = ahead > 1 ? Math.round(ahead) + " km" : (S.tab === "next" ? "ahora" : "km " + Math.round(p.km));
    return `<li><button class="item" type="button" data-id="${p.id}" style="--cc:var(--c-${p.categoria})"><span class="ico">${icoSvg(p.categoria, 14)}</span><span style="min-width:0"><div class="item-t">${esc(p.titulo)}</div><div class="item-s">${CAT[p.categoria].name} · ${esc(p.lugar)}</div></span><span class="item-d">${d}</span></button></li>`;
  }).join("");
}
list.onclick = e => { const b = e.target.closest(".item"); if (!b) return; const p = POIS.find(q => q.id == b.dataset.id);
  setFollow(false); if (!S.on.has(p.categoria)) { S.on.add(p.categoria); applyFilters(); }
  if (mq.matches) setSheet("peek");
  map.setView([p.lat, p.lon], Math.max(map.getZoom(), 12), { animate: false }); markers.get(p.id).openPopup();
  };
function setTab(t) { S.tab = t; $("tabNext").setAttribute("aria-selected", t === "next"); $("tabSeen").setAttribute("aria-selected", t === "seen"); renderList(); }
$("tabNext").onclick = () => setTab("next"); $("tabSeen").onclick = () => setTab("seen");

/* ---------- HUD ---------- */
function where() {
  if (S.mode === "gps" && !S.gps) return "Buscando tu ubicación…";
  const ll = S.mode === "gps" && S.gps && !S.onRoute ? S.gps.ll : pointAt(S.km).ll;
  const [x, y] = proj(ll[0], ll[1]); let best = null, bd = 1e9;
  TOWNS.forEach(t => { const [tx, ty] = proj(t[1], t[2]); const d = Math.hypot(tx - x, ty - y); if (d < bd) { bd = d; best = t[0]; } });
  if (S.mode === "sim" && S.km >= R.total - 0.5) return "Has llegado a Madrid";
  return bd < 5 ? best : `Cerca de ${best}`;
}
let lastListKm = -99;
function updateHud() {
  const noPos = S.mode === "gps" && (!S.gps || !S.onRoute);
  $("sDone").textContent = noPos ? "–" : Math.round(S.km) + " km";
  $("sLeft").textContent = noPos ? Math.round(R.total) + " km" : Math.round(R.total - S.km) + " km";
  let speed = 0, eta, clock;
  if (S.mode === "sim") {
    speed = S.playing && S.km < R.total ? R.speed(S.km) : 0;
    eta = S.tripStart + R.totalMin * 60000; clock = S.tripStart + R.minutes(S.km) * 60000;
  } else {
    speed = S.gps && S.gps.speed != null ? Math.round(S.gps.speed * 3.6) : 0;
    clock = Date.now(); eta = Date.now() + (R.totalMin - R.minutes(noPos ? 0 : S.km)) * 60000;
  }
  $("sSpeed").textContent = speed + " km/h"; $("sEta").textContent = S.mode === "gps" && S.gps && !S.onRoute ? "–" : fmtClock(eta);
  $("where").textContent = where();
  const offRoute = S.mode === "gps" && S.gps && !S.onRoute;
  $("pk").textContent = (S.mode === "gps" && !S.gps ? "Sin posición" : offRoute ? "Fuera de ruta" : pkLabel(S.km)) + " · " + fmtClock(clock);
  if (document.activeElement !== $("scrub")) $("scrub").value = Math.round(S.km / R.total * 1000);
  if (Math.abs(S.km - lastListKm) > 1) { lastListKm = S.km; renderList(); }
  if (S.active) $("cardMeta").textContent = distText(S.active);
}

/* ---------- Simulación ---------- */
const playBtn = $("playBtn");
function setPlayIcon() {
  playBtn.innerHTML = S.playing
    ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
    : '<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
  playBtn.setAttribute("aria-label", S.playing ? "Pausar viaje" : (R && S.km >= R.total ? "Repetir viaje" : "Iniciar viaje"));
}
playBtn.onclick = () => {
  if (S.km >= R.total) resetTrip();
  if (S.km === 0 && !S.playing) S.tripStart = Date.now();
  S.playing = !S.playing; if (S.playing) setFollow(true);
  setPlayIcon(); wake();
};
$("scrub").oninput = e => {
  S.km = e.target.value / 1000 * R.total;
  POIS.forEach(p => { if (p.km - CFG.avisoAntesKm > S.km) { S.seen.delete(p.id); markerState(p); } });
  checkTriggers(); setFollow(true); updateHud(); renderList();
};
$("speed").onchange = e => { S.speed = +e.target.value; };
$("autoPause").onchange = e => { S.autoPause = e.target.checked; };
function resetTrip() { S.km = 0; S.seen.clear(); POIS.forEach(markerState); closeCard(); lastSplit = -1; updateHud(); renderList(); }

/* ---------- GPS real ---------- */
let watchId = null;
function gpsStatus(cls, txt) { $("gpsDot").className = "gps-dot " + cls; $("gpsText").textContent = txt; }
function banner(txt) { const b = $("banner"); b.hidden = !txt; if (txt) b.textContent = txt; }
$("banner").onclick = () => { if (S.gps && !S.onRoute) overview(); else banner(""); };

const IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const gpsBtn = $("gpsBtn");
let gpsWatchdog = null;
function showGpsButton(txt) { gpsBtn.hidden = false; gpsBtn.textContent = txt || "Activar ubicación"; }
function initGps() { // si el permiso ya está concedido, arranca solo; si no, espera a que el usuario toque el botón
  if (!("geolocation" in navigator)) { gpsStatus("err", "Este navegador no ofrece ubicación."); return; }
  if (!window.isSecureContext) { gpsStatus("err", "La ubicación solo funciona con HTTPS."); return; }
  gpsStatus("wait", "Toca «Activar ubicación» para empezar"); showGpsButton();
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: "geolocation" }).then(st => {
      if (st.state === "granted") startGps();
      else if (st.state === "denied") onGpsError({ code: 1 });
    }).catch(() => {});
  }
}
function startGps() {
  gpsBtn.hidden = true; banner("");
  gpsStatus("wait", "Pidiendo tu ubicación…");
  stopGps();
  const opts = { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 };
  // getCurrentPosition, llamado desde un toque, es lo que hace aparecer el aviso de permiso en iPhone
  navigator.geolocation.getCurrentPosition(onFix, onGpsError, opts);
  watchId = navigator.geolocation.watchPosition(onFix, onGpsError, opts);
  clearTimeout(gpsWatchdog);
  gpsWatchdog = setTimeout(() => { if (!S.gps) { gpsStatus("wait", "La ubicación no llega todavía…"); showGpsButton("Reintentar");
    banner(IOS ? "No llega tu ubicación. Comprueba en Ajustes › Privacidad y seguridad › Localización que esté activada y que tu navegador tenga permiso «Al usar la app»." : "No llega tu ubicación. Comprueba que la localización del móvil está activada y que el navegador tiene permiso."); } }, 15000);
}
gpsBtn.onclick = startGps;
function stopGps() { if (watchId != null) navigator.geolocation.clearWatch(watchId); watchId = null; }
function onFix(pos) {
  const c = pos.coords, ll = [c.latitude, c.longitude], first = !S.gps;
  S.gps = { ll, speed: c.speed, heading: Number.isFinite(c.heading) ? c.heading : null, acc: c.accuracy };
  const [x, y] = proj(ll[0], ll[1]); const s = snap(x, y);
  S.onRoute = s.off <= CFG.maxDesvioRutaKm;
  if (S.onRoute) { S.km = s.km; banner(""); }
  else banner(`Estás a ${Math.round(s.off)} km de la ruta. Toca aquí para verla entera.`);
  if (!accCircle) accCircle = L.circle(ll, { radius: c.accuracy, color: C.accent, fillColor: C.accent, fillOpacity: .1, weight: 1, interactive: false }).addTo(map);
  else accCircle.setLatLng(ll).setRadius(c.accuracy);
  gpsStatus("ok", `GPS activo · precisión ${Math.round(c.accuracy)} m`);
  if (first) { clearTimeout(gpsWatchdog); gpsBtn.hidden = true; carMarker.setOpacity(1); setFollow(true); map.setView(ll, 13, { animate: false }); wake(); }
  checkTriggers(); updateHud();
}
function onGpsError(err) {
  if (S.gps && err.code === 3) return; // ya hay posición; un retraso puntual no importa
  if (err.code === 1) {
    clearTimeout(gpsWatchdog); stopGps();
    gpsStatus("err", "Ubicación bloqueada"); showGpsButton("Reintentar");
    banner(IOS
      ? "Ubicación bloqueada. En el iPhone: Ajustes › Privacidad y seguridad › Localización (activada) › tu navegador › «Al usar la app». En Safari, además: botón aA › Ajustes del sitio web › Ubicación › Permitir. Después recarga la página."
      : "Ubicación bloqueada. Toca el candado junto a la dirección › Permisos › Ubicación › Permitir, y recarga la página.");
  }
  else if (err.code === 2) { gpsStatus("err", "No se puede obtener la posición ahora mismo."); showGpsButton("Reintentar"); }
  else gpsStatus("wait", "Buscando señal GPS…");
}

/* ---------- Pantalla encendida ---------- */
let wakeLock = null;
async function wake() {
  const want = $("wake").checked && (S.playing || S.mode === "gps") && document.visibilityState === "visible";
  // algunos navegadores solo conceden el bloqueo tras un toque del usuario
  if (want && !wakeLock && "wakeLock" in navigator) {
    try { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); } catch (e) {}
  } else if (!want && wakeLock) { try { await wakeLock.release(); } catch (e) {} wakeLock = null; }
}
document.addEventListener("visibilitychange", wake);
$("wake").checked = store.get("wake", true);
$("wake").onchange = e => { store.set("wake", e.target.checked); wake(); };
$("narrate").checked = store.get("narrate", false);
$("narrate").onchange = e => { store.set("narrate", e.target.checked); if (!e.target.checked) stopSpeech(); };

/* ---------- Controles del mapa ---------- */
const followBtn = $("followBtn");
function setFollow(v) {
  S.follow = v; followBtn.setAttribute("aria-pressed", v);
  if (map) { map.options.touchZoom = v ? "center" : true; map.options.scrollWheelZoom = v ? "center" : true; map.options.doubleClickZoom = v ? "center" : true; }
  if (v) needRecenter = true;
}
followBtn.onclick = () => { setFollow(!S.follow); if (S.follow && map.getZoom() < 11) map.setZoom(13); };
$("overBtn").onclick = overview;
$("zin").onclick = () => map.zoomIn(); $("zout").onclick = () => map.zoomOut();
window.addEventListener("keydown", e => {
  if (e.target.matches("input,select,textarea")) return;
  if (e.code === "Space" && S.mode === "sim") { e.preventDefault(); playBtn.click(); }
  if (e.key === "Escape") { closeCard(); closeQr(); }
});

/* ---------- Búsqueda ---------- */
$("search").onsubmit = e => {
  e.preventDefault();
  const raw = $("dest").value.trim(), v = raw.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""), msg = $("msg");
  if (v.includes("madrid")) { msg.hidden = true; S.playing = false; setPlayIcon(); resetTrip(); overview(); setTimeout(() => { setFollow(true); map.setZoom(12); }, 1600); }
  else { msg.hidden = false; msg.textContent = raw ? `Por ahora solo está disponible la ruta Granada → Madrid. «${raw}» llegará en una próxima versión.` : "Escribe un destino, por ejemplo Madrid."; }
};

/* ---------- QR y compartir ---------- */
const qrModal = $("qrModal");
function pageUrl() { return location.href.split("#")[0]; }
function closeQr() { qrModal.hidden = true; }
$("qrBtn").onclick = () => {
  const url = pageUrl(); $("qrUrl").value = url;
  if (typeof qrcode === "function") { const q = qrcode(0, "M"); q.addData(url); q.make(); $("qrBox").innerHTML = q.createSvgTag(4, 0); }
  else $("qrBox").innerHTML = '<p style="color:#333">No se ha podido generar el código QR.</p>';
  $("shareBtn").hidden = !navigator.share;
  qrModal.hidden = false; $("qrClose").focus();
};
$("qrClose").onclick = closeQr;
qrModal.onclick = e => { if (e.target === qrModal) closeQr(); };
$("shareBtn").onclick = () => navigator.share({ title: document.title, url: pageUrl() }).catch(() => {});
$("copyBtn").onclick = () => {
  const i = $("qrUrl"), done = () => { $("copyBtn").textContent = "Copiado"; setTimeout(() => $("copyBtn").textContent = "Copiar", 1600); };
  if (navigator.clipboard) navigator.clipboard.writeText(i.value).then(done).catch(() => i.select()); else i.select();
};

/* ---------- Zoom: solo el mapa ---------- */
["gesturestart", "gesturechange", "gestureend"].forEach(t => document.addEventListener(t, e => e.preventDefault(), { passive: false }));
document.addEventListener("touchmove", e => { if (e.touches.length > 1 && !e.target.closest("#map")) e.preventDefault(); }, { passive: false });

/* ---------- Hoja inferior arrastrable (móvil) ---------- */
const mq = matchMedia("(max-width: 820px)");
const panel = $("panel"), sheetHead = $("sheetHead"), playerEl = $("player");
const Sheet = { state: "peek", y: 0 };
function sheetMetrics() {
  const H = panel.offsetHeight, wrap = $("mapwrap").offsetHeight;
  const peek = Math.max(0, H - sheetHead.offsetHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sab")) || 0));
  return { H, full: 0, half: Math.max(0, H - wrap * 0.5), peek };
}
function setSheetY(y, animate = true) {
  panel.classList.toggle("dragging", !animate);
  Sheet.y = y; panel.style.setProperty("--sheet-y", y + "px");
  document.documentElement.style.setProperty("--sheet-vis", Math.max(0, panel.offsetHeight - y) + "px");
}
function setSheet(state, animate = true) {
  if (!mq.matches) return;
  const m = sheetMetrics(); Sheet.state = state; setSheetY(m[state], animate);
  $("sheetGrip").setAttribute("aria-expanded", state !== "peek");
}
function placePlayer() { // en móvil la barra de viaje va en la cabecera de la hoja; en escritorio, sobre el mapa
  if (mq.matches) { if (playerEl.parentElement !== $("sheetSlot")) $("sheetSlot").appendChild(playerEl); requestAnimationFrame(() => setSheet(Sheet.state, false)); }
  else { if (playerEl.parentElement !== $("mapwrap")) $("mapwrap").appendChild(playerEl); panel.style.removeProperty("--sheet-y"); document.documentElement.style.removeProperty("--sheet-vis"); }
  if (map) setTimeout(() => map.invalidateSize(), 50);
}
mq.addEventListener("change", placePlayer);
window.addEventListener("resize", () => { if (mq.matches) setSheet(Sheet.state, false); });
{
  let drag = null;
  sheetHead.addEventListener("pointerdown", e => {
    if (!mq.matches || e.target.closest("button:not(.sheet-grip), input, select, a, label")) return;
    drag = { id: e.pointerId, y0: e.clientY, s0: Sheet.y, t0: performance.now(), moved: false, last: e.clientY, lt: performance.now(), v: 0 };
    sheetHead.setPointerCapture(e.pointerId);
  });
  sheetHead.addEventListener("pointermove", e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dy = e.clientY - drag.y0; if (Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    const now = performance.now(); drag.v = (e.clientY - drag.last) / Math.max(1, now - drag.lt); drag.last = e.clientY; drag.lt = now;
    const m = sheetMetrics(); setSheetY(Math.max(m.full, Math.min(m.peek, drag.s0 + dy)), false);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const m = sheetMetrics(), order = ["full", "half", "peek"];
    if (!drag.moved) { setSheet(Sheet.state === "peek" ? "half" : Sheet.state === "half" ? "full" : "peek"); drag = null; return; }
    let target;
    if (drag.v > 0.45) target = order[Math.min(2, order.indexOf(nearest()) + (nearest() === Sheet.state ? 1 : 0))];
    else if (drag.v < -0.45) target = order[Math.max(0, order.indexOf(nearest()) - (nearest() === Sheet.state ? 1 : 0))];
    else target = nearest();
    function nearest() { return order.reduce((a, b) => Math.abs(m[b] - Sheet.y) < Math.abs(m[a] - Sheet.y) ? b : a); }
    setSheet(target); drag = null;
  };
  sheetHead.addEventListener("pointerup", end); sheetHead.addEventListener("pointercancel", end);
}

/* ---------- Arranque ---------- */
async function boot() {
  setPlayIcon(); renderChips(); placePlayer(); setSheet("peek", false);
  let pois, fallback;
  try { [pois, fallback] = await Promise.all([loadJSON("data/pois.json"), loadJSON("data/ruta-respaldo.json")]); }
  catch (e) { $("loading").textContent = "No se han podido cargar los datos. Abre la web desde un servidor (no con doble clic en el archivo)."; return; }
  let route;
  try { route = await fetchRoute(); }
  catch (e) { route = { ll: smooth(fallback.puntos), km: fallback.distancia_km, min: fallback.duracion_min, src: "respaldo" }; }
  R = buildRoute(route);
  $("routeSrc").textContent = R.src === "osrm" ? "por Jaén, Despeñaperros y La Mancha" : "por Jaén, Despeñaperros y La Mancha (trazado aproximado)";
  $("sumTime").innerHTML = `${fmtDur(R.totalMin)} <small>${R.totalMin >= 60 ? "min · " : "min · "}${Math.round(R.total)} km</small>`;

  POIS = pois.map((p, i) => { const xy = proj(p.lat, p.lon); const s = snap(xy[0], xy[1]); return { ...p, id: i, xy, km: s.km, off: s.off }; })
             .sort((a, b) => a.km - b.km);
  renderChips();
  initMap();
  $("loading").hidden = true;
  updateHud(); renderList();
  if (S.mode === "gps") { overview(); setFollow(false); initGps(); } else checkTriggers();
  wikiBatch();
  requestAnimationFrame(frame);
}
boot();

if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
}
})();
