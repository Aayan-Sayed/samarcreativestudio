/* A realistic Earth that you can fly into. 1 unit = 1 km.
   Far away: NASA imagery with clouds, city lights and atmosphere.
   Up close: satellite tiles in nested patches around the destination, plus real building footprints. */
import * as THREE from 'three';

export const RE = 6371;
const PI = Math.PI, D2R = PI / 180, FOV = 35, TILES = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const smoother = x => { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); };
const vec = (lat, lon, r = 1) => new THREE.Vector3(Math.cos(lat * D2R) * Math.cos(lon * D2R) * r, Math.sin(lat * D2R) * r, -Math.cos(lat * D2R) * Math.sin(lon * D2R) * r);
const frame = (lat, lon) => { const U = vec(lat, lon), E = new THREE.Vector3(-Math.sin(lon * D2R), 0, -Math.cos(lon * D2R)); return { U, E, N: new THREE.Vector3().crossVectors(U, E) }; };
const mercX = (lon, z) => (lon + 180) / 360 * 2 ** z;
const mercY = (lat, z) => { const s = Math.sin(lat * D2R); return (.5 - Math.log((1 + s) / (1 - s)) / (4 * PI)) * 2 ** z; };
const shortest = (a, b) => a + ((b - a + 540) % 360 + 360) % 360 - 180;
const TEAL = new THREE.Color('#2eb8c0');

/* ---------- satellite tile loading ---------- */
const jobs = []; let active = 0; const uploads = [];
function pump() {
  while (active < 12 && jobs.length) {
    const j = jobs.shift(); if (j.set.dead) continue;
    active++; const im = new Image(); im.crossOrigin = 'anonymous';
    const done = ok => { active--; const s = j.set; s.left--; if (!s.dead) { if (ok) { s.ctx.drawImage(im, j.i * 256, j.j * 256); s.ok++; } if (ok || !s.left) { s.dirty = true; if (!uploads.includes(s)) uploads.push(s); } } pump(); };
    im.onload = () => done(true); im.onerror = () => done(false);
    im.src = `${TILES}/${j.z}/${j.y}/${j.x}`;
  }
}

const PATCH_V = 'varying vec2 u;varying vec3 vN;varying vec3 vV;uniform vec3 T;void main(){u=uv;vN=normalize(position+T);vec4 p=modelViewMatrix*vec4(position,1.);vV=p.xyz;gl_Position=projectionMatrix*p;}';
const PATCH_F = `varying vec2 u;varying vec3 vN;varying vec3 vV;uniform sampler2D map;uniform float o;uniform float d;uniform vec3 sun;
void main(){vec4 t=texture2D(map,u);vec2 e=min(u,1.-u);float a=smoothstep(0.,.14,min(e.x,e.y))*t.a*o;
vec3 c=t.a>0.?t.rgb/max(t.a,.01):t.rgb;c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.12);c=pow(c,vec3(.94))*1.04;
c*=mix(.1,1.,smoothstep(-.12,.3,dot(vN,sun)));
float h=smoothstep(d*1.6,d*7.,length(vV));c=mix(c,vec3(.55,.74,.86),h*.75*smoothstep(400.,4.,d));
gl_FragColor=vec4(c,a);}`;

export class Globe {
  constructor(renderer, places, images) {
    this.r = renderer; this.places = places; this.scene = new THREE.Scene(); this.scene.background = new THREE.Color('#00001f');
    this.cam = new THREE.PerspectiveCamera(FOV, 1, .1, 1e5); this.cam.matrixAutoUpdate = true;
    this.sun = new THREE.Vector3(1, 0, 0); this.sets = new Map(); this.time = 0;
    this.s = { lat: 28, lon: 40, d: 30000, p: 0, az: 0, ox: 0, oy: 0 };
    this.flight = null; this.at = null; this.grow = 0;
    const sph = new THREE.SphereGeometry(RE, 256, 160);

    // stars
    const sp = [], sc = []; for (let i = 0; i < 3200; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(60000); sp.push(v.x, v.y, v.z); const b = Math.random() ** 3 * .9 + .12, w = Math.random(); sc.push(b * mix(.8, 1, w), b * .95, b * mix(1, .85, w)); }
    this.stars = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)).setAttribute('color', new THREE.Float32BufferAttribute(sc, 3)), new THREE.PointsMaterial({ size: 1.7, sizeAttenuation: false, vertexColors: true, depthWrite: false, transparent: true }));
    this.stars.renderOrder = -5; this.scene.add(this.stars);

    // atmosphere, brightness from how close each view ray passes to the surface
    this.atmo = new THREE.Mesh(new THREE.SphereGeometry(RE * 1.25, 96, 64), new THREE.ShaderMaterial({
      side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { sun: { value: this.sun }, k: { value: 1 } },
      vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
      fragmentShader: `varying vec3 w;uniform vec3 sun;uniform float k;void main(){vec3 rd=normalize(w-cameraPosition);float t=-dot(cameraPosition,rd);vec3 q=cameraPosition+rd*t;float b=length(q);
        float h=max(b-${RE}.,0.);float a=exp(-h/95.)*.95+exp(-h/330.)*.28;float l=smoothstep(-.35,.55,dot(q/b,sun));
        gl_FragColor=vec4(mix(vec3(.10,.42,.95),vec3(.42,.86,1.),exp(-h/70.))*a*l*k,1.);}` }));
    this.atmo.renderOrder = -4; this.scene.add(this.atmo);

    this.u = { day: { value: null }, night: { value: null }, clouds: { value: null }, surf: { value: null }, sun: { value: this.sun }, co: { value: 0 }, on: { value: 0 }, dist: { value: 1 } };
    // everything is flagged transparent so that renderOrder alone decides what is painted first
    this.earth = new THREE.Mesh(sph, new THREE.ShaderMaterial({
      transparent: true, uniforms: this.u,
      vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 w;void main(){u=uv;n=normalize(position);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 n;varying vec3 w;uniform sampler2D day,night,clouds,surf;uniform vec3 sun;uniform float co,on;
        void main(){vec3 N=normalize(n);vec3 E=normalize(vec3(N.z,0.,-N.x)+1e-5);vec3 No=cross(N,E);
        vec2 px=vec2(1./2048.,1./1024.);vec2 s=texture2D(surf,u).rg;float hx=texture2D(surf,u+vec2(px.x,0.)).r-texture2D(surf,u-vec2(px.x,0.)).r;float hy=texture2D(surf,u+vec2(0.,px.y)).r-texture2D(surf,u-vec2(0.,px.y)).r;
        float sea=smoothstep(.4,.7,s.g);vec3 B=normalize(N-(E*hx+No*hy)*3.2*(1.-sea));
        vec3 V=normalize(cameraPosition-w);float g=dot(N,sun);float l=dot(B,sun);
        vec3 c=texture2D(day,u).rgb;c=mix(c,c*vec3(.62,.86,1.05),sea);c=pow(c,vec3(.88))*1.18;
        float sh=texture2D(clouds,u+vec2(co-.0022,.0016)).r;
        float lit=smoothstep(-.06,.32,g);vec3 col=c*(.03+lit*(.38+.86*max(l,0.)))*(1.-sh*.42);
        vec3 H=normalize(sun+V);float sp=pow(max(dot(N,H),0.),70.)*.55+pow(max(dot(N,H),0.),12.)*.1;col+=vec3(1.,.93,.8)*sp*sea*lit*(1.-sh*.8);
        col=mix(col,col*vec3(1.25,.8,.55),smoothstep(.25,.0,g)*lit*.8);
        vec3 nt=texture2D(night,u).rgb;col+=pow(nt,vec3(1.5))*vec3(1.7,1.25,.75)*smoothstep(.08,-.16,g)*(1.-sh*.6);
        float f=pow(1.-max(dot(N,V),0.),3.2);col=mix(col,vec3(.35,.72,1.),clamp(f*.9*smoothstep(-.2,.5,g),0.,1.));
        gl_FragColor=vec4(col*on,1.);}` }));
    this.earth.renderOrder = 0; this.scene.add(this.earth);

    this.cloud = new THREE.Mesh(new THREE.SphereGeometry(RE + 14, 192, 120), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { ...this.u, a: { value: 1 } },
      vertexShader: 'varying vec2 u;varying vec3 n;varying vec3 w;void main(){u=uv;n=normalize(position);w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;varying vec3 n;varying vec3 w;uniform sampler2D clouds;uniform vec3 sun;uniform float co,on,a;
        void main(){vec2 q=u+vec2(co,0.);float c=texture2D(clouds,q).r;float r=c-texture2D(clouds,q+vec2(.0014,-.001)).r;float g=dot(normalize(n),sun);
        float l=smoothstep(-.1,.4,g);vec3 k=mix(vec3(1.,.72,.5),vec3(1.),smoothstep(0.,.3,g))*(l*(.92+r*1.6)+.015);
        gl_FragColor=vec4(k,smoothstep(.04,.85,c)*a*on*.95);}` }));
    this.cloud.renderOrder = 60; this.scene.add(this.cloud);

    const need = ['day', 'night', 'clouds', 'surf'], src = { day: images.day, night: images.night, clouds: images.clouds, surf: images.surface };
    this.ready = Promise.all(need.map(n => new Promise((ok, no) => new THREE.TextureLoader().load(src[n], t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8; t.generateMipmaps = true; this.u[n].value = t; renderer.initTexture(t); ok(); }, undefined, no)))).then(() => { this.loaded = true; });

    this.arcs = [];
    this.trip = null; this.site = new THREE.Group(); this.site.matrixAutoUpdate = false; this.scene.add(this.site); this.buildSiteProps();
  }

  resize(w, h) { this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
  /* distance at which the globe has the given radius in pixels */
  distFor(px) { const t = Math.atan(px / (this.h / 2) * Math.tan(FOV * D2R / 2)); return RE / Math.sin(t) - RE; }

  arc(a, b) {
    const p = vec(a[0], a[1]), q = vec(b[0], b[1]), ang = p.angleTo(q), pts = [];
    for (let i = 0; i <= 90; i++) { const t = i / 90, s = Math.sin(ang) || 1; pts.push(p.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).addScaledVector(q, Math.sin(t * ang) / s).normalize().multiplyScalar(RE + 6 + Math.sin(PI * t) * Math.min(1500, ang * RE * .2))); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 140, 15, 8), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { p: { value: 0 }, t: { value: 0 }, a: { value: 1 } },
      vertexShader: 'varying float x;void main(){x=uv.x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float x;uniform float p,t,a;void main(){if(x>p)discard;float h=smoothstep(.16,0.,p-x)*step(p,.995);float w=smoothstep(.1,0.,abs(fract(x-t)-.5));gl_FragColor=vec4(mix(vec3(.18,.76,.8),vec3(1.),max(h,w*.8)),(.75+.25*max(h,w))*a);}' }));
    m.renderOrder = 61; m.frustumCulled = false; this.scene.add(m); return m;
  }
  addArcs(from, list) { this.arcs = list.map(b => this.arc(from, b)); }

  /* ---------- destination imagery ---------- */
  prepare(key, now = false) {
    let P = this.sets.get(key);
    if (P) { P.used = performance.now(); if (now) this.prioritise(P); return P; }
    const pl = this.places[key], [lat, lon] = pl.at, T = vec(lat, lon, RE); P = { key, T, levels: [], used: performance.now() }; this.sets.set(key, P);
    for (let z = 4; z <= (pl.maxZ || 18); z++) {
      const n = z < 14 ? 4 : 6, x0 = Math.round(mercX(lon, z) - n / 2), y0 = Math.max(0, Math.round(mercY(lat, z) - n / 2)), G = 28, pos = [], uv = [], idx = [];
      for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) {
        const lo = (x0 + n * i / G) / 2 ** z * 360 - 180, la = Math.atan(Math.sinh(PI * (1 - 2 * (y0 + n * j / G) / 2 ** z))) / D2R, v = vec(la, lo, RE).sub(T);
        pos.push(v.x, v.y, v.z); uv.push(i / G, 1 - j / G);
        if (i < G && j < G) { const a = j * (G + 1) + i, b = a + 1, c = a + G + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
      const cv = document.createElement('canvas'); cv.width = cv.height = n * 256; const tex = new THREE.CanvasTexture(cv); tex.anisotropy = 8; tex.premultiplyAlpha = true;
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: tex }, o: { value: 0 }, d: { value: 1 }, sun: { value: this.sun }, T: { value: T } }, vertexShader: PATCH_V, fragmentShader: PATCH_F }));
      m.position.copy(T); m.renderOrder = z; m.frustumCulled = false; m.visible = false; this.scene.add(m);
      const L = { z, n, x0, y0, W: n * 40075 * Math.cos(lat * D2R) / 2 ** z, mesh: m, cv, ctx: cv.getContext('2d'), tex, left: n * n, ok: 0, up: false, fade: 0, dead: false }; P.levels.push(L);
      const J = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) J.push({ set: L, P, z, i, j, x: ((x0 + i) % 2 ** z + 2 ** z) % 2 ** z, y: y0 + j });
      J.sort((a, b) => Math.hypot(a.i - n / 2 + .5, a.j - n / 2 + .5) - Math.hypot(b.i - n / 2 + .5, b.j - n / 2 + .5)); jobs.push(...J);
    }
    if (now) this.prioritise(P);
    pump(); if (!pl.noSite) this.loadBuildings(key, P);
    if (this.sets.size > 3) { const old = [...this.sets.values()].filter(q => q !== P && q.key !== this.at && q.key !== this.flight?.to && q.key !== this.flight?.from).sort((a, b) => a.used - b.used)[0]; if (old) this.drop(old); }
    return P;
  }
  prioritise(P) { jobs.sort((a, b) => (b.P === P) - (a.P === P)); }
  drop(P) { for (const L of P.levels) { L.dead = true; this.scene.remove(L.mesh); L.mesh.geometry.dispose(); L.mesh.material.dispose(); L.tex.dispose(); L.cv.width = 1; } if (P.city) { P.city.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); this.site.remove(P.city); } this.sets.delete(P.key); }

  /* ---------- buildings ---------- */
  loadBuildings(key, P) {
    const go = () => { if (this.sets.get(key) === P) P.raw = window.SCS_B[key]; };
    if (window.SCS_B?.[key]) return go();
    const s = document.createElement('script'); s.src = `js/places/${key}.js`; s.onload = go; document.head.append(s);
  }
  buildCity(P) {
    const pos = [], nor = [], uv = [], wall = [], tg = [], [lat, lon] = this.places[P.key].at, L = P.levels.find(l => l.z === 17), L8 = P.levels.find(l => l.z === 18);
    const mPer = 40075016.7 * Math.cos(lat * D2R) / 2 ** 17, cx = mercX(lon, 17) - L.x0, cy = mercY(lat, 17) - L.y0;
    const U = (x, y) => [(cx + x / mPer) / L.n, 1 - (cy - y / mPer) / L.n];
    let top = 0; const edges = [];
    const inside = r => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > 0) !== (r[j][1] > 0) && 0 < (r[j][0] - r[i][0]) * -r[i][1] / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
    for (const [h0, mh, ...rings] of P.raw) {
      const out = rings[0], mx = out.reduce((s, q) => s + q[0], 0) / out.length, my = out.reduce((s, q) => s + q[1], 0) / out.length;
      const c = U(mx, my); if (Math.min(c[0], c[1]) < .03 || Math.max(c[0], c[1]) > .97) continue;
      const hit = inside(out) ? 1 : 0, fade = ss(610, 430, Math.hypot(mx, my)), h = Math.max(1.5, h0 * fade); if (hit) top = Math.max(top, h);
      const push = (x, y, z, nx, ny, nz, s, w) => { pos.push(x, z, -y); nor.push(nx, nz, -ny); uv.push(...U(x, y)); wall.push(s, z, w); tg.push(hit); };
      rings.forEach(r => {
        let s = (mx * 7.3 % 5 + 5) % 5;
        for (let i = 0; i < r.length; i++) {
          const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < .05) continue;
          const nx = -dy / l, ny = dx / l;   // tile rings run clockwise once y points north
          for (const [q, z, t] of [[a, mh, s], [b, h, s + l], [b, mh, s + l], [a, mh, s], [a, h, s], [b, h, s + l]]) push(q[0], q[1], z, nx, ny, 0, t, h);
          if (hit) edges.push(a[0], h + .3, -a[1], b[0], h + .3, -b[1], a[0], mh, -a[1], a[0], h, -a[1]);
          s += l;
        }
      });
      const V = rings.map(r => r.map(q => new THREE.Vector2(q[0], q[1]))), all = V.flat();
      for (const f of THREE.ShapeUtils.triangulateShape(V[0], V.slice(1))) {
        let [a, b, d] = f.map(i => all[i]); if ((b.x - a.x) * (d.y - a.y) - (b.y - a.y) * (d.x - a.x) < 0) [b, d] = [d, b];
        for (const q of [a, b, d]) push(q.x, q.y, h, 0, 0, 1, 0, -1);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('wall', new THREE.Float32BufferAttribute(wall, 3)); g.setAttribute('tg', new THREE.Float32BufferAttribute(tg, 1));
    // the sharper zoom 18 patch, expressed in zoom 17 patch coordinates
    const s8 = 2 * L.n / L8.n, off = new THREE.Vector2((2 * L.x0 - L8.x0) / L8.n, 1 - (2 * L.y0 - L8.y0) / L8.n - s8);
    const un = { map: { value: L.tex }, map8: { value: L8.tex }, s8: { value: s8 }, off: { value: off }, grow: { value: 0 }, sun: { value: new THREE.Vector3(-.5, .62, lat > 0 ? .6 : -.6).normalize() }, dist: { value: 1 }, tm: { value: 0 } };
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, uniforms: un,
      vertexShader: `attribute vec3 wall;attribute float tg;varying vec2 u;varying vec3 n;varying vec3 wl;varying float t;varying vec3 vP;varying vec3 vV;uniform float grow;
        void main(){u=uv;n=normal;wl=wall;t=tg;vec3 p=position;float g=smoothstep(0.,1.,grow*2.-length(p.xz)/620.);p.y*=g;vP=p;vec4 q=modelViewMatrix*vec4(p,1.);vV=q.xyz;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `varying vec2 u;varying vec3 n;varying vec3 wl;varying float t;varying vec3 vP;varying vec3 vV;uniform sampler2D map,map8;uniform float s8,dist,tm;uniform vec2 off;uniform vec3 sun;
        float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.5);}
        void main(){vec3 N=normalize(n);vec2 u8=u*s8+off;vec2 e=min(u8,1.-u8);float k=smoothstep(.02,.06,min(e.x,e.y));
        vec3 a=texture2D(map,u).rgb,b=texture2D(map8,u8).rgb;vec3 c;
        if(wl.z<0.){c=mix(a,b,k);c=pow(c,vec3(.92))*1.08;}
        else{vec3 base=texture2D(map,u,4.5).rgb;float lum=dot(base,vec3(.33));c=mix(vec3(.74,.70,.64),base/max(lum,.08)*.62,.38)*mix(.72,1.1,smoothstep(.1,.6,lum));
          float fl=vP.y/3.4,bay=wl.x/2.9;vec2 g=vec2(fract(bay),fract(fl));vec2 id=vec2(floor(bay),floor(fl));vec2 fw=fwidth(vec2(bay,fl));float aa=1.-smoothstep(.25,.7,max(fw.x,fw.y));
          float w=smoothstep(.24,.24+fw.x+.02,g.x)*smoothstep(.78,.78-fw.x-.02,g.x)*smoothstep(.26,.26+fw.y+.02,g.y)*smoothstep(.84,.84-fw.y-.02,g.y);
          w*=step(wl.y,wl.z)*step(vP.y,wl.z-.7);vec3 gl=mix(vec3(.10,.14,.19),vec3(.42,.55,.66),hash(id+floor(wl.z))*.55+.2*clamp(vP.y/60.,0.,1.));
          c=mix(c,mix(c*.78,mix(c*.9,gl,.85),w),aa);c*=mix(1.,.86,step(.93,g.y)*aa);
          c*=.42+.72*max(dot(N,sun),0.)+.14*max(N.x,0.);c*=mix(.62,1.,smoothstep(0.,9.,vP.y));}
        c=mix(c,vec3(.18,.76,.8),t*(wl.z<0.?.16:.30+.1*sin(tm*2.)));
        float h=smoothstep(dist*1.6,dist*7.,length(vV));c=mix(c,vec3(.55,.74,.86),h*.75);gl_FragColor=vec4(c,1.);}` }));
    m.renderOrder = 30; m.frustumCulled = false; m.scale.setScalar(.001);
    const grp = new THREE.Group(); grp.add(m);
    if (edges.length) { const l = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(edges, 3)), new THREE.LineBasicMaterial({ color: '#8ff4f8', transparent: true, opacity: 0 })); l.scale.setScalar(.001); l.renderOrder = 31; l.frustumCulled = false; grp.add(l); P.line = l; }
    grp.visible = false; P.city = grp; P.un = un; P.top = top || 18; this.site.add(grp);
  }

  /* beam, ground rings and the floating project board */
  buildSiteProps() {
    const add = (o, r) => { o.renderOrder = r; o.frustumCulled = false; this.site.add(o); return o; }, basic = f => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { a: { value: 0 }, t: { value: 0 }, map: { value: null } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform float a,t;uniform sampler2D map;' + f });
    this.beam = add(new THREE.Mesh(new THREE.CylinderGeometry(.0016, .0016, 1, 12, 1, true).translate(0, .5, 0), basic('void main(){gl_FragColor=vec4(.45,.95,.98,a*.9);}')), 50);
    this.rings = add(new THREE.Mesh(new THREE.PlaneGeometry(.26, .26).rotateX(-PI / 2), basic('void main(){float r=length(u-.5)*2.;float w=0.;for(int i=0;i<3;i++){float p=fract(t*.28+float(i)/3.);w+=smoothstep(.03,0.,abs(r-p))*(1.-p);}gl_FragColor=vec4(.4,.95,1.,w*a);}')), 29); this.rings.material.depthTest = false;
    this.board = add(new THREE.Mesh(new THREE.PlaneGeometry(.21, .14, 24, 1), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, uniforms: { a: { value: 0 }, map: { value: null } },
      vertexShader: 'varying vec2 u;void main(){u=uv;vec3 p=position;p.z+=p.x*p.x*1.6;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'varying vec2 u;uniform float a;uniform sampler2D map;void main(){vec2 p=(u-.5)*vec2(3.,2.);vec2 q=abs(p)-vec2(1.5,1.)+.09;float d=length(max(q,0.))-.09;float k=1.-smoothstep(-.012,0.,d);if(k<.01)discard;vec3 c=gl_FrontFacing?texture2D(map,u).rgb:vec3(0.,0.,.31);float b=smoothstep(-.05,-.035,d);gl_FragColor=vec4(mix(c,vec3(1.),b),k*a);}' })), 52);
    this.boards = {}; const tl = new THREE.TextureLoader(); for (const k in window.SCS_TEXTURES) this.boards[k] = tl.load(window.SCS_TEXTURES[k]);
  }

  /* ---------- flying ---------- */
  fly(key, to, opts = {}) {
    if (key) this.prepare(key, true);
    const s = this.s, G = opts.G, near = s.d < G * .35, f = { from: this.at, to: key, a: { ...s }, b: { ...to }, G, near, t: 0, T: opts.instant ? .001 : near ? 9 : 6.6, done: opts.done, onArc: false };
    f.b.lon = shortest(s.lon, to.lon); if (!key) f.T = near ? 4.6 : 1.6;
    if (this.trip) { this.scene.remove(this.trip); this.trip.geometry.dispose(); this.trip = null; }
    if (key && this.at && near) this.trip = this.arc(this.places[this.at].at, this.places[key].at);
    this.flight = f; return f;
  }
  step(dt) {
    const f = this.flight, s = this.s; if (!f) return;
    f.t += dt; const u = clamp(f.t / f.T), { a, b } = f, l = Math.log, lg = l(f.G);
    let rot, ld;
    if (!f.to) { rot = smoother(u); ld = mix(l(a.d), l(b.d), smoother(u)); if (f.near) rot = smoother((u - .45) / .55); }
    else if (f.near) { ld = u < .47 ? mix(l(a.d), lg, smoother(u / .47)) : mix(lg, l(b.d), smoother((u - .53) / .47)); rot = smoother((u - .27) / .45); }
    else { ld = u < .2 ? l(a.d) : mix(l(a.d), l(b.d), smoother((u - .2) / .8)); rot = smoother(u / .6); }
    s.lat = mix(a.lat, b.lat, rot); s.lon = mix(a.lon, b.lon, rot); s.d = Math.exp(ld); f.u = u; f.rot = rot;
    const m = smoother(f.near && f.to ? (u - .3) / .5 : u); s.ox = mix(a.ox, b.ox, m); s.oy = mix(a.oy, b.oy, m);
    // tilt and heading follow altitude, so the camera only leans in once it is over the city
    const low = 1 - ss(l(1), l(40), ld), out = f.near && u < .5 || !f.to;
    if (out) { s.p = a.p * Math.min(1, low / Math.max(.001, 1 - ss(l(1), l(40), l(a.d)))); s.az = a.az * ss(l(3000), l(a.d), ld); }
    else { s.p = b.p * low / Math.max(.001, 1 - ss(l(1), l(40), l(b.d))); s.az = b.az - 75 * (1 - ss(l(500), l(b.d), ld)) * D2R; if (s.d > 500) s.az = (b.az - 75 * D2R) * ss(l(6000), l(500), ld); }
    if (this.trip) { this.trip.material.uniforms.p.value = clamp(rot * 1.02); }
    if (u > .5) this.at = f.to;
    if (u >= 1) { this.flight = null; this.at = f.to; f.done?.(); }
  }

  /* ---------- draw ---------- */
  render(dt) {
    this.time += dt; this.step(dt);
    const s = this.s, { U, E, N } = frame(s.lat, s.lon), c = this.cam, d = s.d;
    const H = N.clone().multiplyScalar(Math.cos(s.az)).addScaledVector(E, Math.sin(s.az));
    const T = U.clone().multiplyScalar(RE + .03 * ss(8, 1, d)), cp = Math.cos(s.p), sp = Math.sin(s.p);
    c.position.copy(T).addScaledVector(U, d * cp).addScaledVector(H, -d * sp);
    const up = H.clone().multiplyScalar(cp).addScaledVector(U, sp), fw = U.clone().multiplyScalar(-cp).addScaledVector(H, sp), rt = new THREE.Vector3().crossVectors(fw, up);
    c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(rt, up, fw.negate()));
    c.near = d * .04; c.far = d > 300 ? d + 70000 : d * 90 + 900;
    c.setViewOffset(this.w, this.h, -s.ox * this.w, -s.oy * this.h, this.w, this.h); c.updateMatrixWorld();
    this.sun.copy(U).multiplyScalar(.66).addScaledVector(E, -.62).addScaledVector(N, .36).normalize();
    this.stars.visible = this.atmo.visible = d > 300;
    if (this.loaded) this.u.on.value = Math.min(1, this.u.on.value + dt * .9); this.atmo.material.uniforms.k.value = this.u.on.value;
    this.u.co.value = this.time * .00022; const ca = ss(260, 2600, d); this.cloud.material.uniforms.a.value = ca; this.cloud.visible = ca > .01;

    // one texture upload per frame keeps the flight smooth
    const cur = uploads.findIndex(x => x.dead || !x.left || performance.now() - (x.last || 0) > 700);
    if (cur > -1) { const [x] = uploads.splice(cur, 1); if (!x.dead) { x.tex.needsUpdate = true; x.last = performance.now(); if (x.ok) x.up = true; } }
    const show = this.flight ? (this.flight.u > .5 || !this.flight.near ? this.flight.to : this.flight.from) || this.flight.from : this.at || this.homeKey;
    for (const P of this.sets.values()) {
      const on = P.key === show && T.distanceTo(P.T) < 9000;
      for (const L of P.levels) { if (L.up) L.fade = Math.min(1, L.fade + dt * 2.2); const o = on ? (1 - ss(L.W * (L.z < 7 ? .55 : 1.3), L.W * (L.z < 7 ? 1.25 : 2.5), d)) * L.fade : 0, m = L.mesh; m.visible = o > .003; m.material.uniforms.o.value = o; m.material.uniforms.d.value = d; }
      if (!P.city && P.raw && P.levels.every(l => l.z < 17 || l.up) && (!this.flight || P.key === this.flight.to)) this.buildCity(P);
      if (P.city) P.city.visible = on && d < 14;
    }
    const P = this.sets.get(show), near = P && P.city && d < 14;
    this.site.visible = !!near;
    if (near) {
      const f = frame(...this.places[P.key].at); this.site.matrix.makeBasis(f.E, f.U, f.N.clone().negate()).setPosition(P.T); this.site.matrixWorldNeedsUpdate = true;
      const g = 1 - ss(1.4, 9, d); P.gr = this.flight ? g : Math.min(g, (P.gr ?? 0) + dt * .8); P.un.grow.value = P.gr; P.un.dist.value = d; P.un.tm.value = this.time;
      const v = 1 - ss(1.25, 3.2, d), hgt = P.top * .001; if (P.line) P.line.material.opacity = v * .95;
      this.beam.material.uniforms.a.value = v; this.beam.scale.y = hgt + .05; this.rings.material.uniforms.a.value = v; this.rings.material.uniforms.t.value = this.time;
      const k = this.small ? .8 : 1; this.board.material.uniforms.a.value = v; this.board.material.uniforms.map.value = this.boards[P.key]; this.board.scale.setScalar(k * mix(.5, 1, v)); this.board.position.y = hgt + .05 + .07 * k + Math.sin(this.time * .9) * .0025;
      this.board.rotation.set(-(PI / 2 - s.p) * .55, -s.az, 0, 'YXZ');
    }
    for (const a of this.arcs) { a.visible = a.material.uniforms.p.value > .001; a.material.uniforms.t.value = this.time * .12; }
    if (this.trip) { this.trip.material.uniforms.t.value = 0; this.trip.material.uniforms.a.value = ss(300, 2500, d); this.trip.visible = d > 300; }
    this.r.render(this.scene, c);
  }
  /* page position of a place, and whether it faces the camera */
  project(lat, lon) {
    const p = vec(lat, lon, RE), n = p.clone().normalize(), f = n.dot(this.cam.position.clone().sub(p).normalize()); p.project(this.cam);
    return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h, f };
  }
}
export { clamp, mix, ss };
