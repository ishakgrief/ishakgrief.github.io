// Scena 3D: dokumenty mają cztery układy (chaos, teczki, wykres, paczka), a przewijanie przechodzi między nimi.
(() => {
  const view = $('view'), cv = $('c'), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { document.body.classList.add('nogl'); $('add').onclick = () => { docs.push({ k: Math.random() * 8 | 0 }); texts(); }; return; }
  const V = (x, y, z) => new THREE.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = x => (x = clamp(x), x * x * (3 - 2 * x)), mix = (a, b, t) => a + (b - a) * t;
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.12;
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 60), G = new THREE.Group(); cam.position.z = 14; scene.add(G);

  // Odbicia: małe studio ze świecącymi panelami
  { const s = new THREE.Scene(); s.background = new THREE.Color(0x1b0d20);
    const pan = (c, i, w, h, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    pan(0xffffff, 9, 5, 2, 0, 7, 2); pan(0xfff0f3, 5, 2, 6, -7, 1, 3); pan(0xff6f8d, 5, 3, 5, 7, -1, 1); pan(0x8f6cff, 3, 6, 3, 0, -2, -7); pan(0xffffff, 3, 1, 5, 4, 3, 6);
    const pm = new THREE.PMREMGenerator(gl); scene.environment = pm.fromScene(s, .03).texture; scene.environmentIntensity = .75; }
  const sun = new THREE.DirectionalLight(0xfff2ea, 2.6); sun.position.set(-5, 8, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 5; sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 7, bottom: -7, near: 1, far: 30 }); scene.add(sun);
  const rim = new THREE.PointLight(0xff5f86, 70, 30); rim.position.set(6, -2, -4); scene.add(rim);

  // Dokumenty
  const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.redraw = () => { draw(x, w, h); t.needsUpdate = true; }; t.redraw(); return t; };
  const TINT = ['#ff8fa3', '#8f6cff', '#ffb38a', '#e0496b'];
  const paper = KIND.map(([cat, type, who, sum], i) => canvasTex(512, 720, (x, w, h) => {
    x.fillStyle = '#fffaf7'; x.fillRect(0, 0, w, h); x.fillStyle = TINT[cat]; x.fillRect(0, 0, w, 26);
    x.fillStyle = '#1a0f1f'; x.font = '600 46px "Inter Tight",Inter,sans-serif'; x.fillText(type, 44, 104);
    x.font = '500 26px Inter,sans-serif'; x.fillStyle = '#6f5c78'; x.fillText(who, 44, 146); x.fillText('nr ' + (118 + i * 7) + '/12', 354, 146);
    for (let r = 0; r < 6; r++) { const y = 206 + r * 48; x.fillStyle = '#e7dde6'; x.fillRect(44, y + 26, w - 88, 2); x.fillStyle = '#b9a9bf'; x.fillRect(44, y, 130 + (r * 67 + i * 41) % 130, 12); x.fillRect(w - 44 - 50 - (r * 31 + i * 13) % 36, y, 50 + (r * 31 + i * 13) % 36, 12); }
    x.fillStyle = TINT[cat] + '33'; x.fillRect(44, 526, w - 88, 92); x.fillStyle = '#1a0f1f'; x.font = '500 28px Inter,sans-serif'; x.fillText('Razem', 66, 582); x.textAlign = 'right'; x.font = '600 44px "Inter Tight",Inter,sans-serif'; x.fillText(sum + ',00 zł', w - 66, 587); x.textAlign = 'left';
    for (let b = 0, X = 44; X < 250; b++) { const q = 3 + (b * 7 + i * 5) % 6; x.fillRect(X, 650, q, 36); X += q + 4; } }));
  const geo = new THREE.BoxGeometry(1, 1.41, .014, 10, 14, 1);
  { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + .16 * p.getX(i) ** 2 + .035 * Math.sin(p.getY(i) * 2.6)); geo.computeVertexNormals(); }
  const edge = new THREE.MeshStandardMaterial({ color: 0xf4e6e6, roughness: .8 }), mats = paper.map(t => { const f = new THREE.MeshStandardMaterial({ map: t, roughness: .62 }); return [edge, edge, edge, edge, f, edge]; });

  // Kalkulator
  const rr = (w, h, r, d, b = .06) => { const pts = [], x = w / 2 - r, y = h / 2 - r, q = r - b; [[x, -y, -1], [x, y, 0], [-x, y, 1], [-x, -y, 2]].forEach(([cx, cy, k]) => { for (let i = 0; i <= 12; i++) { const a = (k + i / 12) * Math.PI / 2; pts.push(new THREE.Vector2(cx + q * Math.cos(a), cy + q * Math.sin(a))); } });
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: d - 2 * b, bevelSize: b, bevelThickness: b, bevelSegments: 8 }); g.translate(0, 0, -d / 2 + b); return g; };
  const gloss = (c, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .28, clearcoat: 1, clearcoatRoughness: .08, ...o });
  const K = new THREE.Group(), put = (g, m, x, y, z, p = K) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  put(rr(2.7, 3.9, .48, .62, .14), gloss(0xff6f8d), 0, 0, 0); put(rr(2.24, .98, .2, .12, .04), gloss(0x24112b, { roughness: .12 }), 0, 1.22, .32);
  const total = () => stats().reduce((a, b) => a + b, 0);
  const scr = canvasTex(640, 240, (x, w, h) => { x.clearRect(0, 0, w, h); x.textAlign = 'right'; x.fillStyle = '#ffd3db'; x.font = '300 128px "Inter Tight",Inter,sans-serif'; x.fillText(N(total()), w - 28, 172); x.font = '500 32px Inter,sans-serif'; x.fillStyle = '#ff8fa3'; x.fillText('zł', w - 28, 52); });
  put(new THREE.PlaneGeometry(2.05, .77), new THREE.MeshBasicMaterial({ map: scr, transparent: true, toneMapped: false }), 0, 1.22, .385).castShadow = false;
  const kg = rr(.47, .42, .15, .24, .06), kw = gloss(0xfff4f2), kd = gloss(0x3a1c44), kv = gloss(0x8f6cff), keys = [];
  const sym = (s, col, size = 84) => new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false, map: canvasTex(128, 128, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = col; x.font = `600 ${size}px "Inter Tight",Inter,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 64, 68); }) }), syms = [], sg = new THREE.PlaneGeometry(.3, .3);
  '789÷456×123−0,%='.split('').forEach((s, i) => { const c = i % 4, r = i >> 2, o = put(kg, c === 3 ? (r === 3 ? kv : kd) : kw, -.84 + c * .56, .34 - r * .53, .38), m = sym(s, c === 3 ? '#fff' : '#3a1c44'); syms.push(m.map); put(sg, m, 0, 0, .126, o).castShadow = false; keys.push(o); });
  G.add(K);

  // Monety i znak gotowe
  const cg = new THREE.CylinderGeometry(.34, .34, .09, 48), cr = new THREE.TorusGeometry(.3, .045, 12, 48), gold = new THREE.MeshPhysicalMaterial({ color: 0xffc27a, metalness: .55, roughness: .24, clearcoat: 1 }), zl = sym('zł', '#a3522a', 78), zg = new THREE.PlaneGeometry(.4, .4), coins = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(), a = put(cg, gold, 0, 0, 0, g); a.rotation.x = Math.PI / 2; put(cr, gold, 0, 0, .045, g); put(cr, gold, 0, 0, -.045, g); put(zg, zl, 0, 0, .048, g).castShadow = false; { const b = put(zg, zl, 0, 0, -.048, g); b.rotation.y = Math.PI; b.castShadow = false; } G.add(g); const an = i / 9 * 6.28 + .3; coins.push({ g, s: R() * 6, a: [V(Math.cos(an) * (2.5 + R()), Math.sin(an) * (2.2 + R() * .7), 1 + R() * 1.6), V(Math.cos(an) * 3.5, Math.sin(an) * 3.6, -2.4), V(-2.6 + i * .66, -2.35, 1.6), V(Math.cos(an) * 2.6, -1.1 + Math.sin(i * 2) * .3, Math.sin(an) * 2.2)] }); }
  const tick = new THREE.Group(), tm = gloss(0xff6f8d); { const a = put(new THREE.CapsuleGeometry(.17, .5, 12, 28), tm, -.36, -.02, 0, tick), b = put(new THREE.CapsuleGeometry(.17, 1.2, 12, 28), tm, .245, .23, 0, tick); a.rotation.z = Math.PI / 4; b.rotation.z = -Math.PI / 4; } G.add(tick);

  // Układy
  const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), flat = -Math.PI / 2;
  function make(d, drop) {
    d.m = new THREE.Mesh(geo, mats[d.k]); d.m.castShadow = d.m.receiveShadow = true; G.add(d.m); d.s = R() * 6.28; d.r = R();
    const i = docs.indexOf(d), an = i * 2.39996, q = Math.sqrt((i % 44 + 6) / 50); d.c = V(Math.cos(an) * q * 4.1, Math.sin(an) * q * 3.5, (R() - .62) * 4.6); if (d.c.length() < 2.6 && d.c.z > -1) d.c.z = -1.4 - R() * 2;
    d.e = [(R() - .5) * 1.5, (R() - .5) * 1.7, (R() - .5) * 1.8]; d.m.position.copy(d.c); if (drop) { const q = R() * 6.28; d.c = V(Math.cos(q) * (2.5 + R() * .9), Math.sin(q) * (2.3 + R() * .8), 1 + R() * 1.2); d.m.position.set(-2, 7, 4); d.e = [-.1, .35, (R() - .5) * .5]; } }
  function lay() { const n = [0, 0, 0, 0], tot = [0, 0, 0, 0]; docs.forEach(d => tot[KIND[d.k][0]]++);
    docs.forEach((d, i) => { const c = KIND[d.k][0], r = n[c]++, x = (c - 1.5) * 1.34;
      d.q = [null, E(-.12, 0, 0), E(flat, 0, 0), E(flat, 0, (d.r - .5) * .16)];
      d.p = [d.c, V(x, 1.75 - r * 3.3 / Math.max(1, tot[c] - 1), r * .055 - .3), V(x, -2.1 + r * .2, 0), V(-.55, -1.75 + i * .034, .9)]; }); tops = tot.map(t => -2.1 + t * .2); topN = -1.75 + docs.length * .034; }
  let tops = [], topN = 0; docs.forEach(d => make(d)); lay();
  const press = { k: 0, t: 0 };
  $('add').onclick = () => { if (docs.length >= 74) docs.splice(0, 1).forEach(d => G.remove(d.m)); const d = { k: Math.random() * 8 | 0 }; docs.push(d); make(d, 1); lay(); texts(); press.k = Math.random() * 16 | 0; press.t = 1; if (still) draw(0); };
  labels = () => { scr.redraw(); if (still) draw(0); };
  document.fonts && Promise.all(['600 46px "Inter Tight"', '300 128px "Inter Tight"', '500 28px Inter'].map(f => document.fonts.load(f, 'Ażł0'))).then(() => { paper.concat(syms, zl.map).forEach(t => t.redraw()); scr.redraw(); if (still) draw(0); }).catch(() => {});

  // Kamera i ruch
  let W, H, nar, mx = 0, my = 0, tx = 0, ty = 0, p = 0, clock = 0, last = 0, raf = 0, seen = true, slow = 0, dpr = Math.min(devicePixelRatio || 1, 2);
  const secs = [...document.querySelectorAll('.sc')], lbs = [...document.querySelectorAll('.lb')], tmp = V(0, 0, 0), qa = new THREE.Quaternion(), eu = new THREE.Euler();
  function size() { W = view.clientWidth; H = view.clientHeight; if (!W || !H) return; nar = innerWidth < 900; gl.setPixelRatio(nar ? Math.min(dpr, 1.75) : dpr); gl.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); if (still) draw(0); }
  const goal = () => { const y = -$('stage').getBoundingClientRect().top, h = secs[0].offsetHeight, r = clamp(y / h, 0, 3), k = Math.min(2, Math.floor(r)); return k + clamp((r - k - .22) / .7); };
  const st = (a, f) => { const k = Math.min(2, Math.floor(f)); return mix(a[k], a[k + 1], sm(f - k)); };
  function draw(dt) {
    if (!view.clientHeight || !secs[0].offsetHeight) return;
    clock += dt; const g = goal(), snap = still || dt === 0; p = snap ? g : p + (g - p) * (1 - Math.exp(-dt * 7)); mx += (tx - mx) * .06; my += (ty - my) * .06;
    const half = Math.tan(cam.fov * Math.PI / 360) * cam.position.z, hw = half * cam.aspect, sc = nar ? Math.min(hw / 2.75, half / 4.6) : Math.min(1, hw / 6.6);
    G.position.set(nar ? st([0, 0, 0, -.12], p) : hw * .46, nar ? half * .36 : st([0, 0, .38, 0], p), 0); G.scale.setScalar(sc * st(nar ? [1, 1, 1, 1.15] : [1, 1.12, 1.13, 1.32], p));
    G.rotation.set(st([.02, .08, .42, .38], p) + my * .12, st([-.12, nar ? -.2 : -.42, nar ? -.28 : -.5, -.35], p) + mx * .28, 0);
    docs.forEach((d, i) => { const k = Math.min(2, Math.floor(p)), t = sm((p - k) * 1.45 - d.r * .45), w = 1 - clamp(p * 2), bob = still ? 0 : clock;
      tmp.lerpVectors(d.p[k], d.p[k + 1], t); tmp.z += Math.sin(t * Math.PI) * (1 + d.r * 1.4); tmp.y += Math.sin(bob * .7 + d.s) * .13 * w;
      eu.set(d.e[0] + Math.sin(bob * .5 + d.s) * .16 * w, d.e[1] + Math.cos(bob * .42 + d.s) * .22 * w, d.e[2]); d.q[0] = d.q[0] || new THREE.Quaternion(); d.q[0].setFromEuler(eu); qa.slerpQuaternions(d.q[k], d.q[k + 1], t);
      const f = snap ? 1 : 1 - Math.exp(-dt * 9); d.m.position.lerp(tmp, f); d.m.quaternion.slerp(qa, f); });
    const kx = st([0, 0, 3.4, nar ? .85 : 1.1], p), ky = st([0, -13, -13, nar ? .35 : .1], p), ks = st([1.12, .7, .5, nar ? .6 : .78], p); K.visible = ky > -11; K.position.set(kx, ky + (still ? 0 : Math.sin(clock * .9) * .08 * (1 - clamp(p))), st([.4, 1, 0, -.9], p)); K.scale.setScalar(ks); K.rotation.set(-.12 + my * .1, .34 + mx * .25 + (still ? 0 : Math.sin(clock * .5) * .07), st([-.12, .5, .3, -.06], p));
    press.t = Math.max(0, press.t - dt * 2.4); keys.forEach((o, i) => o.position.z = .38 - (i === press.k ? Math.sin(press.t * Math.PI) * .13 : 0));
    coins.forEach((c, i) => { const k = Math.min(2, Math.floor(p)); c.g.position.lerpVectors(c.a[k], c.a[k + 1], sm(p - k)); c.g.position.y += still ? 0 : Math.sin(clock + c.s) * .08; c.g.rotation.set(.3, clock * .8 + c.s, .2); });
    const e = sm((p - 2.55) / .4); tick.visible = e > .01; tick.scale.setScalar(Math.max(.001, e * 1.05)); tick.position.set(-.62, topN + .95 + (1 - e) * 2.4, .9); tick.rotation.y = still ? .3 : .3 + Math.sin(clock * .8) * .35;
    G.updateMatrixWorld(); const a = clamp(1 - Math.abs(p - 2) * 4); lbs.forEach((l, i) => { l.style.opacity = a; if (a) { tmp.set((i - 1.5) * 1.34, tops[i] + .3, 0).applyMatrix4(G.matrixWorld).project(cam); l.style.transform = `translate(${(tmp.x + 1) / 2 * W}px,${(1 - tmp.y) / 2 * H}px) translate(-50%,-100%)`; } });
    gl.render(scene, cam);
  }
  function loop(t) { raf = 0; const d = Math.min(.05, (t - last) / 1000 || .016), real = t - last; last = t; draw(d);
    if (real > 42 && real < 400) { if (++slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; size(); } } else slow = Math.max(0, slow - 1); run(); }
  function run() { if (!raf && seen && !document.hidden && !still) raf = requestAnimationFrame(loop); }
  new ResizeObserver(size).observe(view); size(); draw(0);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = performance.now(); run(); }).observe($('stage'));
  document.addEventListener('visibilitychange', () => { last = performance.now(); run(); });
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  if (still) addEventListener('scroll', () => draw(0), { passive: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('nogl'); });
  window.kwitek = { draw, docs };
  run();
})();
