// Żywa postać w banerze: każdy slajd ma swojego bohatera, a głowa patrzy za kursorem.
(() => {
  const cv = $('cv'), still = matchMedia('(prefers-reduced-motion:reduce)').matches; let gl;
  try { gl = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true }); } catch (e) { document.body.classList.add('nogl'); return; }
  gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
  const { zrob, P, swiatlo } = Postac, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 1, 400), PI = Math.PI, H = PI / 2; const rim = swiatlo(sc, 0xffffff, innerWidth < 700 ? 1024 : 2048);
  const hero = (id, pose, hold, x = 0, z = 0, k = 1) => { const j = zrob(id).poza(pose), w = new THREE.Group(); if (hold) j.trzymaj(...hold); w.add(j.root); w.position.set(x, 0, z); w.scale.setScalar(k); j.w = w; j.base = {}; for (const n of ['head', 'armR', 'armL', 'legR', 'legL', 'body']) j.base[n] = j[n].rotation.clone(); return j; };
  const float = (o, x, y, z, k, a = -.4) => { o.scale.setScalar(k); o.position.set(x, y, z); o.rotation.set(.1, a, .12); o.y0 = y; o.a0 = a; return o; };
  const make = [
    () => ({ rim: 0xffffff, h: [hero('gracz', { root: [0, -.28, 0], armR: [-2.35, 0, -.5], armL: [-.5, 0, .75], head: [0, .12, .05] }, [P.kilof(), 'armR', [2.35, 0, .55], 1.05])], f: [float(P.klejnot(0x35d6cf, 0xc4fffb), 21, 33, 2, .46), float(P.moneta(), 22, 15, 4, .4), float(P.moneta(), -22, 14, 2, .3, .5)] }),
    () => ({ rim: 0xffe08a, h: [hero('krol', { root: [0, .22, 0], armR: [-.6, 0, -.6], armL: [-2.35, 0, .6], head: [0, -.1, -.04] })], f: [float(P.moneta(), 17.5, 38, 6, .92, -.45), float(P.moneta(), -20, 33, 0, .38, .5), float(P.klejnot(), -24, 17, 2, .42, .5), float(P.klucz(), 23, 14, 0, .46)] }),
    () => ({ rim: 0xffc0a0, h: [hero('rycerz', { root: [0, .42, 0], armR: [-2.5, 0, -.3], armL: [-.8, -.2, .15], head: [0, -.1, 0], legR: [.2, 0, 0], legL: [-.3, 0, 0] }, [P.miecz(), 'armR', [2.5, 0, .35], 1.1], -13, 0), hero('wiking', { root: [0, -.42, 0], armR: [-.7, 0, -.5], armL: [-2.6, 0, .3], head: [0, .1, 0], legR: [-.3, 0, 0], legL: [.2, 0, 0] }, [P.topor(), 'armL', [2.6, 0, .5], 1.1], 14, 2)], f: [] }),
    () => ({ rim: 0xd8ffb8, h: [hero('lowca', { root: [0, -.25, 0], armR: [-.35, 0, -.5], armL: [-2.75, 0, .45], head: [0, .1, .08] }), ], f: [float(P.luk(), -21, 27, -3, 1, .5), float(P.klucz(), 24, 21, 2, .5)] })
  ], made = [];
  let cur = null, old = null, t0 = 0, time = 0, last = 0, raf = 0, seen = true, W = 1, Hh = 1, mx = 0, my = 0, tx = 0, ty = 0, dpr = Math.min(devicePixelRatio || 1, 2), slow = 0;
  onSlide = i => { if (cur && cur.i === i) return; const n = made[i] ||= (o => { const g = new THREE.Group(); o.h.forEach(j => g.add(j.w)); o.f.forEach(q => g.add(q)); o.g = g; o.i = i; sc.add(g); return o; })(make[i]()); if (old && old !== n) old.g.visible = false; old = cur; cur = n; cur.g.visible = true; fit(); rim.color.setHex(n.rim); t0 = still ? 1 : 0; if (still) { if (old) old.g.visible = false; draw(0); } };
  function size() { W = cv.clientWidth; Hh = cv.clientHeight; if (!W || !Hh) return; gl.setPixelRatio(dpr); gl.setSize(W, Hh, false); cam.aspect = W / Hh; const d = Math.max(74, 88 / Math.max(.6, cam.aspect) * .92); cam.position.set(0, 31, d); cam.lookAt(0, d > 80 ? 24 : 27.5, 0); cam.updateProjectionMatrix(); fit(); if (still) draw(0); }
  // Na wąskim ekranie dodatki przysuwają się do postaci, a dwóch wojowników jest mniejszych
  function fit() { const n = cam.aspect < 1.15; made.forEach(o => { if (!o) return; o.g.scale.setScalar(o.i === 2 ? (n ? .72 : .86) : 1); o.g.position.x = o.i === 2 ? -2 : 0; o.f.forEach(q => { q.x0 ??= q.position.x; q.position.x = q.x0 * (n ? .78 : 1); }); }); }
  const back = x => { const c = 1.6, y = x - 1; return 1 + (c + 1) * y * y * y + c * y * y; };
  function draw(dt) {
    if (!cur || !cv.clientWidth) return; time += dt; t0 = Math.min(1, t0 + dt * 1.7); mx += (tx - mx) * .09; my += (ty - my) * .09; const e = back(t0), s = still ? 0 : 1;
    cur.g.position.y = (1 - e) * -62; cur.g.rotation.y = (1 - t0) ** 2 * 2.4; if (old) { old.g.position.y = -t0 * t0 * 160; if (t0 > .7) { old.g.visible = false; old = null; } }
    cur.h.forEach((j, i) => { const b = j.base, q = time * 1.7 + i * 1.8, S = Math.sin(q) * s; j.head.rotation.set(b.head.x + my * .32 + S * .02, b.head.y + mx * .65, b.head.z + S * .025); j.armR.rotation.set(b.armR.x + S * .07, b.armR.y, b.armR.z - Math.cos(q) * .05 * s); j.armL.rotation.set(b.armL.x - S * .07, b.armL.y, b.armL.z + Math.cos(q) * .05 * s); j.body.position.y = 24 + S * .22; j.body.rotation.y = b.body.y + mx * .12; if (j.cape) j.cape.rotation.x = .24 + Math.sin(q * .8) * .07 * s; if (cur.i === 3) j.armL.rotation.z = .45 + Math.sin(time * 5) * .22 * s; });
    cur.f.forEach((o, i) => { o.position.y = o.y0 + Math.sin(time * 1.3 + i * 2) * 1.1 * s; o.rotation.y = o.a0 + Math.sin(time * .9 + i) * .45 * s; });
    gl.render(sc, cam);
  }
  function loop(t) { raf = 0; const real = t - last, d = Math.min(.05, real / 1000 || .016); last = t; draw(d); if (real > 42 && real < 400) { if (++slow > 45 && dpr > 1) { dpr = Math.max(1, dpr - .5); slow = 0; size(); } } else slow = Math.max(0, slow - 1); run(); }
  const run = () => { if (!raf && seen && !document.hidden && !still) raf = requestAnimationFrame(loop); };
  new ResizeObserver(size).observe(cv); size(); onSlide(sl);
  new IntersectionObserver(e => { seen = e[0].isIntersecting; last = performance.now(); run(); }).observe(cv); document.addEventListener('visibilitychange', () => { last = performance.now(); run(); });
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / innerWidth * 1.6)); ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .4) / innerHeight * 1.4)); }, { passive: true });
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); document.body.classList.add('nogl'); });
  run();
})();
