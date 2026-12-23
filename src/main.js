import * as THREE from 'three';
import Lenis from 'lenis';
import { Globe } from './globe.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mix = (a, b, t) => a + (b - a) * t;
const root = document.documentElement, C = window.SCS, HDR = $('#top');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null, renderer = null;
const go = (y, now) => lenis ? lenis.scrollTo(y, { immediate: !!now, duration: 1.6 }) : scrollTo(0, y);

/* ---------- contact details, form, menu, case studies ---------- */
{
  const c = C.contact, li = [], a = (h, t) => { const l = document.createElement('li'), e = document.createElement(h ? 'a' : 'span'); if (h) e.href = h; e.textContent = t; l.append(e); li.push(l); };
  if (c.email) a('mailto:' + c.email, c.email);
  if (c.phone) a('tel:' + c.phone.replace(/[^+\d]/g, ''), c.phone);
  if (c.whatsapp) a('https://wa.me/' + c.whatsapp, 'WhatsApp');
  if (c.address) a('', c.address);
  if (c.hours) a('', c.hours);
  for (const [k, n] of [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['x', 'X']]) if (c[k]) a(c[k], n);
  $('#details').append(...li);
  $('#yr').textContent = new Date().getFullYear();
  $('#form').addEventListener('submit', e => {
    e.preventDefault();
    const f = new FormData(e.target);
    location.href = `mailto:${c.email}?subject=${encodeURIComponent(f.get('need') + ' for ' + f.get('name'))}&body=${encodeURIComponent(f.get('message') + '\n\n' + f.get('name') + '\n' + f.get('email'))}`;
    $('#note').textContent = `Your email app should be open now. If not, write to ${c.email}.`;
  });
  const m = $('#menu'), set = o => { HDR.classList.toggle('open', o); m.setAttribute('aria-expanded', o); m.textContent = o ? 'Close' : 'Menu'; };
  m.onclick = () => set(!HDR.classList.contains('open'));
  $('#nav').addEventListener('click', () => set(false));
  addEventListener('keydown', e => e.key === 'Escape' && set(false));
}
const dlg = $('#case'), keys = Object.keys(C.projects);
dlg.setAttribute('data-lenis-prevent', '');
function openCase(k) {
  const p = C.projects[k]; if (!p) return;
  const nk = keys[(keys.indexOf(k) + 1) % keys.length];
  $('#case-b').innerHTML = `<div class="ch"><p class="k">${p.kind}</p><h2 id="case-t">${p.name}</h2><p>${p.intro}</p></div>` +
    p.parts.map(([h, t, im]) => `<section class="cp"><div><h3>${h}</h3><p>${t}</p></div><div class="ci">${im.map(i => `<img src="assets/work/${i}.webp" alt="${p.name}: ${h.toLowerCase()}" loading="lazy">`).join('')}</div></section>`).join('') +
    `<div class="cn"><a class="btn" href="#work/${nk}">Next: ${C.projects[nk].name}, ${C.places[nk].city}</a><a class="txt" href="#talk">Start a project like this</a></div>`;
  if (!dlg.open) dlg.showModal();
  dlg.scrollTop = 0; lenis?.stop();
}
dlg.addEventListener('close', () => { if (!visiting) lenis?.start(); if (!globe && location.hash.startsWith('#work/')) history.replaceState(null, '', location.pathname + location.search); });
$('#close').onclick = () => dlg.close();

/* ---------- visiting a project on the globe ---------- */
let globe = null, visiting = null;
const visit = $('#visit'), panel = $('#panel'), where = $('#where'), live = $('#live');
const order = i => keys[(i + keys.length) % keys.length];
function goTo(k) {
  const p = C.projects[k], pl = C.places[k]; if (!p) return;
  if (!globe) return openCase(k);
  if (visiting === k) return;
  if (dlg.open) dlg.close();
  const first = !visiting; visiting = k; root.classList.add('visiting'); root.classList.remove('landed'); visit.hidden = false; lenis?.stop();
  if (first) { $('#main').inert = true; globe.s = { ...homeView() }; }
  const i = keys.indexOf(k), nk = order(i + 1);
  $('#v-next').textContent = small() ? 'Next' : 'Next: ' + C.places[nk].city; $('#v-next').setAttribute('aria-label', 'Next: ' + C.places[nk].city); $('#v-globe').textContent = small() ? 'Globe' : 'Back to globe';
  live.textContent = `Flying to ${pl.city}, ${pl.country}`;
  where.innerHTML = `${pl.city}<small>${pl.country}</small>`;
  look.p = look.tp = small() ? 50 * D : 57 * D; look.az = look.taz = pl.view * D; look.d = look.td = small() ? 1.15 : .86; look.auto = 0;
  globe.fly(k, { lat: pl.at[0], lon: pl.at[1], d: look.d, p: look.p, az: look.az, ox: small() ? 0 : .15, oy: small() ? -.17 : .1 }, { G: globeDist(), instant: reduce, done: () => {
    const im = p.parts.flatMap(q => q[2]).slice(0, 2);
    panel.innerHTML = `<p class="at">${pl.site}<br>${pl.city}, ${pl.country}</p><h2 id="v-name">${p.name}</h2><p class="k">${p.kind}</p><p>${p.intro}</p><div class="pics">${im.map(n => `<img src="assets/work/${n}.webp" alt="${p.name} design work">`).join('')}</div><button class="btn" id="v-case">Full case study</button><p class="set">We chose this setting because it suits the project. ${pl.site} is not the client and is not connected with this work.</p>`;
    panel.scrollTop = 0; $('#v-case').onclick = () => openCase(k);
    root.classList.add('landed'); live.textContent = `Arrived: ${p.name}, at ${pl.site}, ${pl.city}`; panel.focus({ preventScroll: true });
    look.t0 = performance.now(); globe.prepare(nk);
  } });
}
function leave() {
  if (!visiting) return;
  const at = C.places[visiting].at; root.classList.remove('landed'); live.textContent = 'Back to the globe';
  scrollTo(0, 0); spin.lat = spin.tlat = clamp(at[0], -35, 45); spin.lon = spin.tlon = at[1]; spin.v = 0;
  const h = homeView(); visiting = null;
  globe.fly(null, h, { G: globeDist(), instant: reduce, done: () => { if (visiting) return; visit.hidden = true; root.classList.remove('visiting'); $('#main').inert = false; lenis?.start(); } });
}
$('#v-globe').onclick = () => { history.pushState(null, '', location.pathname + location.search); leave(); };
$('#v-next').onclick = () => { location.hash = 'work/' + order(keys.indexOf(visiting) + 1); };
$('#v-prev').onclick = () => { location.hash = 'work/' + order(keys.indexOf(visiting) - 1); };
addEventListener('keydown', e => {
  if (!visiting || dlg.open) return;
  if (e.key === 'Escape') $('#v-globe').click(); else if (e.key === 'ArrowRight') $('#v-next').click(); else if (e.key === 'ArrowLeft') $('#v-prev').click();
});
function route() {
  const h = location.hash.slice(1);
  if (h.startsWith('work/')) return goTo(h.slice(5));
  if (dlg.open) dlg.close(); leave();
}
function target(h) {
  if (h === 'home' || h === 'work') return 0;
  if (h === 'talk' && root.classList.contains('fx')) return R.talk.top + vh * .9;
  const e = document.getElementById(h); return e ? e.getBoundingClientRect().top + scrollY : null;
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  if (dragged) { dragged = false; if (a.closest('#pins')) { e.preventDefault(); return; } }
  const h = a.getAttribute('href').slice(1);
  if (h.startsWith('work/')) { if (location.hash === '#' + h) goTo(h.slice(5)); return; }
  if (h === 'main') return;
  e.preventDefault(); if (dlg.open) dlg.close();
  if (visiting) { leave(); if (h !== 'home') { globe.flight.t = 1e3; globe.step(0); } }
  const y = target(h); if (y != null) { go(y); history.replaceState(null, '', '#' + h); }
});
addEventListener('hashchange', route); addEventListener('popstate', () => { if (visiting && !location.hash.startsWith('#work/')) leave(); });

/* ---------- turning the globe by hand ---------- */
const D = Math.PI / 180, small = () => vw < 861;
const spin = { lat: 24, lon: 40, tlat: 24, tlon: 40, v: 2.2, hold: 0 }, look = { p: 1, az: 0, d: 1, tp: 1, taz: 0, td: 1 };
let dragged = false;
{
  const pts = new Map(); let pinch = 0, moved = 0;
  const down = e => { if (e.target.closest('#panel,#ctl')) return; pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; dragged = false; };
  const move = e => {
    const q = pts.get(e.pointerId); if (!q || !globe) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; q[0] = e.clientX; q[1] = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) dragged = true;
    if (visiting) {
      if (pts.size === 2) { const [a, b] = [...pts.values()], l = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) look.td = clamp(look.td * pinch / l, .42, 3.2); pinch = l; return; }
      look.taz -= dx * .0045; look.tp = clamp(look.tp - dy * .003, 18 * D, 66 * D); look.t0 = performance.now() + 4000;
    } else { const k = 34 / globeR(); spin.tlon -= dx * k * 1.6; if (e.pointerType === 'mouse') spin.tlat = clamp(spin.tlat + dy * k * 1.6, -60, 70); spin.hold = performance.now(); }
  };
  const up = e => { pts.delete(e.pointerId); pinch = 0; };
  for (const el of [$('#home'), visit]) el.addEventListener('pointerdown', down);
  addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  visit.addEventListener('wheel', e => { if (e.target.closest('#panel')) return; e.preventDefault(); look.td = clamp(look.td * Math.exp(e.deltaY * .0012), .42, 3.2); }, { passive: false });
}
const globeR = () => small() ? Math.min(vw * .46, vh * .235) : Math.min(vh * .43, vw * .27);
const globeDist = () => globe.distFor(globeR());
const homeView = () => ({ lat: spin.lat, lon: spin.lon, d: globeDist(), p: 0, az: 0, ox: small() ? 0 : .225, oy: small() ? -.2 : .02 });
let pinEls = [];
function makePins() {
  const box = $('#pins'), add = (k, pl, name) => { const a = document.createElement(k ? 'a' : 'div'); if (k) { a.href = '#work/' + k; a.tabIndex = -1; a.draggable = false; } else a.className = 'hq'; const i = document.createElement('i'), s = document.createElement('span'); s.textContent = name; const w = document.createElement('a'); if (!k) { w.className = 'hq'; w.append(i, s); box.append(w); pinEls.push({ el: w, at: pl.at }); return; } a.append(i, s); box.append(a); pinEls.push({ el: a, at: pl.at, k }); };
  add(null, C.studio, 'Our studio, ' + C.studio.city); for (const k of keys) add(k, C.places[k], `${C.projects[k].name}, ${C.places[k].city}`);
  const hot = (k, on) => { for (const p of pinEls) if (p.k === k) p.el.classList.toggle('on', on); $(`#list a[data-k="${k}"]`).classList.toggle('on', on); };
  let wait = 0;
  for (const a of $$('#list a')) { const k = a.dataset.k, inn = () => { hot(k, true); const at = C.places[k].at; spin.tlat = clamp(at[0] * .8, -40, 45); spin.tlon = spin.lon + ((at[1] - spin.lon + 540) % 360 + 360) % 360 - 180; spin.hold = performance.now() + 3000; clearTimeout(wait); wait = setTimeout(() => globe.prepare(k), 350); }, out = () => { hot(k, false); clearTimeout(wait); }; a.addEventListener('pointerenter', inn); a.addEventListener('pointerleave', out); a.addEventListener('focus', inn); a.addEventListener('blur', out); }
  for (const p of pinEls) if (p.k) { p.el.addEventListener('pointerenter', () => { hot(p.k, true); spin.hold = performance.now() + 1500; }); p.el.addEventListener('pointerleave', () => hot(p.k, false)); }
}
function world(y, dt) {
  const now = performance.now(), s = globe.s;
  if (visiting || globe.flight) {
    if (!globe.flight && visiting) {
      if (!reduce && now - (look.t0 || 0) > 0) { look.auto = mix(look.auto, 1, .02); look.taz += dt * .035 * look.auto; } else look.auto = 0;
      const e = 1 - Math.exp(-dt * 6); look.p = mix(look.p, look.tp, e); look.az = mix(look.az, look.taz, e); look.d = mix(look.d, look.td, e); s.p = look.p; s.az = look.az; s.d = look.d;
    }
    const f = globe.flight, u = f?.u || 0, o = f?.to ? ss(.42, .56, u) * (1 - ss(.9, 1, u)) : 0;
    where.style.opacity = o; where.style.transform = `scale(${.9 + u * .14})`;
    $('#pins').style.visibility = 'hidden'; $('#credit').style.visibility = s.d < 4000 ? 'visible' : 'hidden';
    globe.arcs.forEach(a => a.material.uniforms.p.value = 0); globe.render(dt); return;
  }
  // idle rotation, gentle pull after dragging
  if (now > spin.hold + 2500 && !reduce && y < vh) spin.tlon -= dt * spin.v;
  const e = 1 - Math.exp(-dt * 4.5); spin.lat = mix(spin.lat, spin.tlat, e); spin.lon = mix(spin.lon, spin.tlon, e);
  const h = homeView(), st = C.studio.at, near = (a, b) => a + ((b - a + 540) % 360 + 360) % 360 - 180;
  if (y < R.wall.top) {
    const p = ss(0, 1, y / vh), q = clamp((y - R.reach.top) / (R.reach.h - vh));
    Object.assign(s, h); s.lat = mix(h.lat, 22, p); s.lon = mix(h.lon, near(h.lon, st[1] - 12 + q * 24), p); s.d = h.d * mix(1, small() ? .95 : .8, p); s.ox = mix(h.ox, small() ? 0 : .2, p); s.oy = mix(h.oy, small() ? -.14 : 0, p);
    globe.arcs.forEach((a, i) => a.material.uniforms.p.value = ss(i * .05, .5 + i * .05, q + (reduce ? 1 : 0)));
  } else {
    globe.homeKey = '_home'; globe.prepare('_home');
    const q = root.classList.contains('fx') ? clamp((y + vh - R.talk.top) / (vh * 1.95)) : 1, t = ss(.08, 1, q), G = globeDist();
    s.lat = st[0]; s.lon = mix(st[1] - 50, st[1], ss(0, .5, q)); s.d = Math.exp(mix(Math.log(G), Math.log(24), t)); s.p = 38 * D * ss(.75, 1, t); s.az = -.5 * ss(.6, 1, t); s.ox = small() ? 0 : .22 * ss(.2, 1, t); s.oy = 0;
    globe.arcs.forEach(a => a.material.uniforms.p.value = 0);
  }
  globe.render(dt);
  const box = $('#pins'); box.style.visibility = 'visible'; box.style.opacity = 1 - ss(0, .3, y / vh);
  if (y < vh * .5) for (const p of pinEls) { const v = globe.project(...p.at), o = globe.loaded ? ss(.12, .3, v.f) : 0; p.el.style.transform = `translate(${v.x}px,${v.y + y}px)`; p.el.style.opacity = o; p.el.style.visibility = o > .1 ? '' : 'hidden'; }
}

/* ---------- layout ---------- */
let vw = 1, vh = 1; const R = {};
function measure() {
  vw = root.clientWidth; vh = innerHeight;
  for (const id of ['home', 'reach', 'wall', 'services', 'ai', 'process', 'voices', 'talk']) { const r = document.getElementById(id).getBoundingClientRect(); R[id] = { top: r.top + scrollY, h: r.height, tone: document.getElementById(id).dataset.tone }; }
  if (renderer) size();
}

/* ---------- 3D ---------- */
const NAVY = new THREE.Color('#000050'), TEAL = new THREE.Color('#2eb8c0'), WHITE = new THREE.Color('#ffffff'), MID = new THREE.Color('#0f5482');
const N = 480, M = 14, CAM = 12, FOV = 35;
let scene, camera, geo, rib, P, NR, CO;
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
const v = () => new THREE.Vector3();
const T1 = v(), S1 = v(), N1 = v(), A1 = v(), B1 = v();

/* a "line" is N points, a side vector, a half width, a half thickness and a colour per point */
const line = (pts, side, w, th, col) => ({ pts, side, w, th, col, m: new THREE.Matrix4(), q: new THREE.Quaternion(), k: 1 });

function resample(poly, soft) {
  let p = poly.map(a => new THREE.Vector3(...a)), d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + p[i].distanceTo(p[i - 1]));
  const out = [], L = d[d.length - 1]; let j = 0;
  for (let i = 0; i < N; i++) { const s = L * i / (N - 1); while (j < p.length - 2 && d[j + 1] < s) j++; out.push(p[j].clone().lerp(p[j + 1], (s - d[j]) / (d[j + 1] - d[j] || 1))); }
  for (let k = 0; k < soft; k++) { const c = out.map(q => q.clone()); for (let i = 1; i < N - 1; i++) out[i].copy(c[i - 1]).add(c[i]).add(c[i + 1]).multiplyScalar(1 / 3); }
  return out;
}
function tube(poly, soft = 40, r = .055) {
  const pts = resample(poly, soft), side = []; let s = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < N; i++) { const t = pts[Math.min(N - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(); s = s.clone().addScaledVector(t, -s.dot(t)); if (s.lengthSq() < 1e-4) s.set(1, 0, 0).addScaledVector(t, -t.x); s.normalize(); side.push(s.clone()); }
  const w = pts.map((_, i) => r * Math.sqrt(Math.min(1, .02 + Math.min(i, N - 1 - i) / 4)));
  return line(pts, side, w, w, pts.map((_, i) => TEAL.clone().lerp(NAVY, ss(.1, .95, i / N))));
}
const arc = (cx, cy, r, a, b, z = 0, n = 24, ry = r) => Array.from({ length: n + 1 }, (_, i) => { const t = a + (b - a) * i / n; return [cx + r * Math.cos(t), cy + ry * Math.sin(t), z]; });
const PI = Math.PI;
function shapes() {
  const bez = (a, b, c, d) => Array.from({ length: 21 }, (_, i) => { const t = i / 20, u = 1 - t; return [0, 1, 2].map(k => u * u * u * (a[k] || 0) + 3 * u * u * t * (b[k] || 0) + 3 * u * t * t * (c[k] || 0) + t * t * t * (d[k] || 0)); });
  const nib = [...bez([0, -1.05], [.12, -.5], [.62, -.2], [.62, .3]), ...bez([.62, .3], [.62, .6], [.4, .7], [.36, 1]), [-.36, 1, 0], ...bez([-.36, 1], [-.4, .7], [-.62, .6], [-.62, .3]), ...bez([-.62, .3], [-.62, -.2], [-.12, -.5], [0, -1.05]), [0, .1, .06], ...arc(0, .25, .15, -PI / 2, PI * 1.5, .06)];
  const q = .72, box = [[-q, -q, q], [q, -q, q], [q, q, q], [-q, q, q], [-q, q, -q], [q, q, -q], [q, -q, -q], [-q, -q, -q], [-q, -q, q]];
  const heart = Array.from({ length: 61 }, (_, i) => { const t = PI + i / 60 * 2 * PI; return [.36 * Math.sin(t) ** 3, .19 + .024 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), .14]; });
  const bub = [...heart, [0, -.55, 0], ...arc(.68, -.23, .32, -PI / 2, 0), ...arc(.68, .55, .32, 0, PI / 2), ...arc(-.68, .55, .32, PI / 2, PI), ...arc(-.68, -.23, .32, PI, PI * 1.35), [-.72, -.98, 0], [-.3, -.55, 0], [-.02, -.55, 0]];
  const bag = [...arc(0, .42, .36, PI, 0, .12, 24, .55), [.74, .42, 0], [.88, -.95, 0], [-.88, -.95, 0], [-.74, .42, 0], [-.36, .42, 0], ...arc(0, .42, .36, PI, 0, -.22, 24, .55)];
  const knot = Array.from({ length: 200 }, (_, i) => { const t = i / 199 * 2 * PI; const r = .62 + .27 * Math.cos(3 * t); return [r * Math.cos(2 * t), r * Math.sin(2 * t), .34 * Math.sin(3 * t)]; });
  const x = .52, chair = [[-x, 1, -.62], [-x, -.08, -.42], [-x, -.02, .58], [-x, -.95, .5], [-x, -.95, -.6], [x, -.95, -.6], [x, -.95, .5], [x, -.02, .58], [x, -.08, -.42], [x, 1, -.62], [-x + .03, 1, -.62]];
  return [tube(nib, 8), tube(box, 24, .06), tube(bub, 8), tube(bag, 14), tube(knot, 2, .075), tube(chair, 34, .06)];
}
let forms, narrow = false;
function init3D() {
  renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene(); scene.background = WHITE.clone();
  camera = new THREE.PerspectiveCamera(FOV, 1, .1, 200); camera.position.z = CAM;
  // studio lighting made of the logo's own colours
  const es = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  es.background = new THREE.Color('#7fcfd6');
  const soft = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); es.add(m); };
  soft('#ffffff', 5, 0, 8, 3, 9, 5); soft('#ffffff', 3, -8, 2, 5, 3, 8); soft('#0a2f6b', 1, 0, -7, 0, 16, 16); soft('#000050', 1, 8, 0, 1, 4, 10); soft('#ffffff', 2, 5, 3, 8, 2, 5);
  scene.environment = pm.fromScene(es, .03).texture; scene.environmentIntensity = .75;
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(-3, 6, 8); scene.add(key);

  geo = new THREE.BufferGeometry(); P = new Float32Array(N * M * 3); NR = new Float32Array(N * M * 3); CO = new Float32Array(N * M * 3);
  for (const [n, a] of [['position', P], ['normal', NR], ['color', CO]]) geo.setAttribute(n, new THREE.BufferAttribute(a, 3).setUsage(THREE.DynamicDrawUsage));
  const idx = []; for (let i = 0; i < N - 1; i++) for (let j = 0; j < M; j++) { const a = i * M + j, b = i * M + (j + 1) % M; idx.push(a, b, a + M, b, b + M, a + M); }
  geo.setIndex(idx);
  rib = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .32, clearcoat: .7, clearcoatRoughness: .18, side: THREE.DoubleSide }));
  rib.frustumCulled = false; scene.add(rib);

  forms = shapes();
}
function size() {
  const h = $('#gl').clientHeight || vh;
  renderer.setSize(vw, h, false); camera.aspect = vw / h; camera.updateProjectionMatrix();
  narrow = vw < 861; if (globe) { globe.small = narrow; globe.resize(vw, h); }
}
/* screen rectangle -> world position on the z = 0 plane */
function slot(el) {
  const r = el.getBoundingClientRect(), H = 2 * CAM * Math.tan(FOV * PI / 360), h = $('#gl').clientHeight || vh, k = H / h;
  return { x: (r.left + r.width / 2 - vw / 2) * k, y: -(r.top + r.height / 2 - h / 2) * k, r: r.width / 2 * k };
}
const E1 = new THREE.Euler();
function place(l, s, scale, rx, ry, rz) { l.q.setFromEuler(E1.set(rx, ry, rz)); l.k = scale; l.m.compose(new THREE.Vector3(s.x, s.y, s.z || 0), l.q, new THREE.Vector3(scale, scale, scale)); }
const px = new Float32Array(N * 3);
function draw(a, b, t, stag, reveal = 1) {
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), e = b ? ss(0, 1, t * (1 + stag) - (1 - u) * stag) : 0;
    A1.copy(a.pts[i]).applyMatrix4(a.m); if (b) A1.lerp(B1.copy(b.pts[i]).applyMatrix4(b.m), e);
    A1.toArray(px, i * 3);
  }
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), e = b ? ss(0, 1, t * (1 + stag) - (1 - u) * stag) : 0, i0 = Math.max(0, i - 1) * 3, i1 = Math.min(N - 1, i + 1) * 3;
    T1.set(px[i1] - px[i0], px[i1 + 1] - px[i0 + 1], px[i1 + 2] - px[i0 + 2]).normalize();
    S1.copy(a.side[i]).applyQuaternion(a.q); if (b) S1.lerp(B1.copy(b.side[i]).applyQuaternion(b.q), e);
    S1.addScaledVector(T1, -S1.dot(T1)); if (S1.lengthSq() < 1e-6) S1.set(0, 0, 1); S1.normalize(); N1.crossVectors(T1, S1);
    let w = a.w[i] * a.k, h = a.th[i] * a.k; const c = a.col[i]; let r = c.r, g = c.g, bl = c.b;
    if (b) { const d = b.col[i]; w = mix(w, b.w[i] * b.k, e); h = mix(h, b.th[i] * b.k, e); r = mix(r, d.r, e); g = mix(g, d.g, e); bl = mix(bl, d.b, e); }
    const cut = ss(0, .04, reveal * 1.04 - u); w = Math.max(w * cut, 1e-4); h = Math.max(h * cut, 1e-4);
    for (let j = 0; j < M; j++) {
      const f = j / M * 2 * PI, cs = Math.cos(f), sn = Math.sin(f), o = (i * M + j) * 3;
      P[o] = px[i * 3] + S1.x * cs * w + N1.x * sn * h; P[o + 1] = px[i * 3 + 1] + S1.y * cs * w + N1.y * sn * h; P[o + 2] = px[i * 3 + 2] + S1.z * cs * w + N1.z * sn * h;
      const l = Math.hypot(cs * h, sn * w) || 1, nx = cs * h / l, ny = sn * w / l;
      NR[o] = S1.x * nx + N1.x * ny; NR[o + 1] = S1.y * nx + N1.y * ny; NR[o + 2] = S1.z * nx + N1.z * ny;
      CO[o] = r; CO[o + 1] = g; CO[o + 2] = bl;
    }
  }
  geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = geo.attributes.color.needsUpdate = true;
}

/* ---------- frame ---------- */
const slots = { sv: $('#services .slot') };
const svs = $$('.sv'), rows = $$('.row'), cards = $$('.card'), trackEl = $('.track'), steps = $$('.step'), over = $('.over');
const show = (el, o, tf) => { el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden'; if (tf != null) el.style.transform = tf; };
const prog = r => clamp((scrollY - r.top) / (r.h - vh));
let t0 = 0, lastY = 0, last = 0;

function frame(now) {
  requestAnimationFrame(frame);
  lenis?.raf(now); if (!t0) t0 = now;
  const time = (now - t0) / 1000, y = scrollY, dt = Math.min(.05, (now - last) / 1000); last = now;
  header(y);
  mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
  if (fx && !visiting) dom(y);
  if (document.hidden || dlg.open) return;
  const on = (r) => y + vh > r.top && y < r.top + r.h;
  if (visiting || globe.flight || y < R.wall.top || y + vh > R.talk.top) return world(y, dt);
  if (fx && on(R.services)) { services(y, time); renderer.render(scene, camera); }
}
const K = 6;
function services(y, time) {
  const g = prog(R.services) * (K - .35), i = Math.min(K - 1, Math.floor(g)), fr = i < K - 1 ? clamp((g - i - .55) / .45) : 0, s = slot(slots.sv);
  s.y += Math.sin(time * .8) * .05;
  const enter = clamp((y + vh - R.services.top) / vh), set = (l, k) => place(l, s, s.r * .98, .18 + mouse.y * .2, (k === 5 ? .75 : k === 1 ? .6 : k === 4 ? time * .5 : .3) + Math.sin(time * .45) * .28 + mouse.x * .4, k === 0 ? -.45 : 0);
  set(forms[i], i); if (fr) set(forms[i + 1], i + 1);
  draw(forms[i], fr ? forms[i + 1] : null, fr, .7, ss(.35, 1, enter));
  svs.forEach((el, k) => { const d = g - k - .27, o = k === 0 && d < 0 ? 1 : k === K - 1 && d > 0 ? 1 : 1 - ss(.36, .5, Math.abs(d)); show(el, o, `${narrow ? '' : 'translateY(-50%) '}translateY(${-Math.sign(d) * (1 - o) * 60}px)`); });
}
function header(y) {
  let tone = 'd'; for (const k in R) if (y + 40 >= R[k].top) tone = R[k].tone;
  if (visiting) tone = 'w';
  HDR.classList.toggle('tone-w', tone === 'w'); HDR.classList.toggle('bar', y > 60 && y >= R.wall.top - 60 && !visiting);
  if (Math.abs(y - lastY) > 4) { HDR.classList.toggle('up', y > lastY && y > vh * .5 && !visiting); lastY = y; }
}
function dom(y) {
  const vis = r => y + vh > r.top - 100 && y < r.top + r.h + 100;
  if (vis(R.wall)) {
    const p = (y + vh - R.wall.top) / (R.wall.h + vh);
    rows.forEach((r, i) => { const w = r.firstElementChild.offsetWidth; r.style.transform = `translateX(${-(i % 2 ? 1 - p : p) * w * .8}px)`; });
  }
  if (vis(R.ai)) cards.forEach((c, i) => { const n = cards[i + 1]; const p = n ? clamp(1 - n.getBoundingClientRect().top / vh) : 0; c.style.transform = p ? `scale(${1 - p * .1}) rotateX(${-p * 9}deg)` : ''; });
  if (vis(R.process)) {
    const p = prog(R.process); trackEl.style.transform = `translateX(${-p * (trackEl.scrollWidth - vw)}px)`;
    steps.forEach((s, i) => { const q = s.getBoundingClientRect(), d = clamp((q.left + q.width / 2 - vw / 2) / vw, -1, 1); s.style.transform = `perspective(1200px) rotateY(${-d * 34}deg)`; if (i === 2) over.style.clipPath = `inset(0 ${ss(.32, -.12, d) * 100}% 0 0)`; });
  }
}

/* ---------- start ---------- */
const fx = !reduce;
async function images() {
  const n = ['day', 'night', 'clouds', 'surface'];
  if (location.protocol !== 'file:') return Object.fromEntries(n.map(k => [k, `assets/globe/${k}.webp`]));
  await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'js/globe-local.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  return window.SCS_GLOBE;
}
(async () => {
  try {
    init3D();
    globe = new Globe(renderer, { ...C.places, _home: { at: C.studio.at, maxZ: 14, noSite: true } }, await images());
    globe.addArcs(C.studio.at, keys.map(k => C.places[k].at)); makePins();
    root.classList.add('g3'); if (fx) { root.classList.add('fx'); lenis = new Lenis({ lerp: .1 }); }
  } catch (e) { renderer = globe = null; root.classList.remove('fx', 'g3'); console.warn('3D is not available here, showing the simple version.', e); }
  window.scsGlobe = globe;
  measure(); new ResizeObserver(measure).observe(document.body); addEventListener('resize', measure);
  addEventListener('pointermove', e => { mouse.tx = e.clientX / vw * 2 - 1; mouse.ty = e.clientY / vh * 2 - 1; });
  if (renderer) requestAnimationFrame(frame); else { header(scrollY); addEventListener('scroll', () => header(scrollY)); }
  const h = location.hash.slice(1);
  if (h.startsWith('work/')) { if (globe) await globe.ready.catch(() => {}); route(); } else if (h) { const y = target(h); if (y != null) requestAnimationFrame(() => go(y, true)); }
})();
