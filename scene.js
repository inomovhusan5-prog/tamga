// The scroll story: one day passes as you scroll (dawn, midday, sunset, night) while medicine boxes gain their marks.
// Loaded only on the pharmacist page, after the words are on screen. Without WebGL the page still reads fully.
{
const story = document.getElementById('story'), stage = document.getElementById('stage'), panels = [...story.querySelectorAll('.panel')];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SKIES = ['#ffd27a', '#8fd0f5', '#f49a78', '#243a7a'], SUNS = ['#fff3cf', '#ffffff', '#d94a22', '#ffe3a3'];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t), mix = (a, b, t) => a + (b - a) * t;
const progress = () => clamp(-story.getBoundingClientRect().top / (story.offsetHeight - innerHeight || 1)) * 3;
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
// Hold each time of day, then change quickly between panels, so text always sits on its own sky.
const at = p => { const i = Math.min(2, Math.floor(p)); return [i, ease(clamp((p - i - .22) / .56))]; };
const blend = (list, p) => { const [i, f] = at(p), a = hex(list[i]), b = hex(list[i + 1]); return a.map((v, k) => Math.round(mix(v, b[k], f))); };

let onSort = () => {};
function flat(p) {
  stage.style.background = 'rgb(' + blend(SKIES, p) + ')';
  panels.forEach((el, i) => { const o = 1 - clamp((Math.abs(p - i) - .3) * 4); el.style.opacity = o; el.style.visibility = o ? 'visible' : 'hidden'; });
}

// ---- "Which box?" game. Works with or without 3D.
const ASK = [['bedtime', 2], ['morning', 0], ['evening', 1]], NAMES = ['circle', 'triangle', 'square'];
let round = 0, busy = false;
const cue = document.getElementById('cue'), told = document.getElementById('told'), picks = document.getElementById('picks');
const art = window.TamgaArt;
function ask() {
  const [when, m] = ASK[round];
  cue.innerHTML = art.sky(['morning', 'midday', 'evening', 'bedtime'].indexOf(when)) + art.mark(m);
  cue.setAttribute('aria-label', 'The card shows ' + when + ' and a ' + NAMES[m]);
}
picks.innerHTML = NAMES.map((n, i) => `<button type="button" data-m="${i}" aria-label="Box marked with a ${n}">${art.mark(i)}</button>`).join('');
function pick(m) {
  if (busy) return;
  const right = m === ASK[round][1];
  told.textContent = right ? 'That’s the one. You didn’t need a word.' : 'Not that box. Look for the same shape.';
  onSort(m, right);
  if (right) { busy = true; setTimeout(() => { round = (round + 1) % ASK.length; busy = false; ask(); }, 1900); }
}
picks.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.m); };
ask();

function build() {
  const T = THREE, col = c => new T.Color(c).convertSRGBToLinear();
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.domElement.setAttribute('aria-hidden', 'true'); stage.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); cam.position.z = 14;

  // Soft studio reflections, made here so no image has to load.
  const room = new T.Scene(); room.background = col('#9aa3b8');
  [[0, 7, 2, 9, 6, 5], [-8, 2, 3, 3, 8, 3], [8, 1, 4, 2, 7, 2.5]].forEach(([x, y, z, w, h, k]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); });
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .04).texture; pm.dispose();
  const gloss = (c, o) => new T.MeshPhysicalMaterial({ color: col(c), roughness: .28, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .75, ...o });
  const hemi = new T.HemisphereLight('#ffffff', '#d9b48a', .35), key = new T.DirectionalLight('#ffffff', 1);
  key.position.set(-4, 8, 8); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.radius = 6; key.shadow.bias = -.0008; key.shadow.normalBias = .03;
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, far: 30 }); scene.add(hemi, key);

  const mesh = (g, m, shadow = true) => { const x = new T.Mesh(g, m); x.castShadow = shadow; x.receiveShadow = shadow; return x; };
  function poly(pts, r) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]; };
      const u = to(a), v = to(b); i ? s.lineTo(...u) : s.moveTo(...u); s.quadraticCurveTo(p[0], p[1], ...v);
    });
    s.closePath(); return s;
  }
  const puff = (shape, depth, b) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 10, curveSegments: 24 }); g.center(); return g; };
  const round2d = r => new T.Shape(Array.from({ length: 72 }, (_, i) => new T.Vector2(Math.cos(i / 36 * Math.PI) * r, Math.sin(i / 36 * Math.PI) * r)));
  const ring = round2d(.75);

  // Same three shapes and colours as the first three marks on every card.
  const marks = [[ring, '#c43f1c'], [poly([[-.95, -.8], [.95, -.8], [0, .85]], .22), '#17728f'], [poly([[-.72, -.72], [.72, -.72], [.72, .72], [-.72, .72]], .2), '#7a3fa0']]
    .map(([s, c]) => mesh(puff(s, .28, .26), gloss(c)));

  // A label nobody can read, which is how it looks to someone who cannot read it.
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 720; const c2 = cv.getContext('2d');
  c2.fillStyle = '#fff'; c2.fillRect(0, 0, 512, 720); c2.strokeStyle = '#8a91ad'; c2.lineCap = 'round';
  const squig = (y, w, t) => { c2.lineWidth = t; c2.beginPath(); for (let x = 60; x < 60 + w; x += 3) { const v = y + Math.sin(x * .21) * t * 1.3 + Math.sin(x * .083 + y) * t; x === 60 ? c2.moveTo(x, v) : c2.lineTo(x, v); } c2.stroke(); };
  squig(80, 330, 9); squig(130, 240, 6);
  [540, 575, 610, 645].forEach((y, i) => squig(y, [390, 350, 380, 210][i], 4));
  const label = new T.CanvasTexture(cv); label.encoding = T.sRGBEncoding; label.anisotropy = 4;
  const boxGeo = puff(poly([[-.95, -1.35], [.95, -1.35], [.95, 1.35], [-.95, 1.35]], .06), .8, .05);
  const boxes = marks.map(() => {
    const g = new T.Group(), front = mesh(new T.PlaneGeometry(1.86, 2.62), new T.MeshStandardMaterial({ map: label, color: '#dcdfe8', roughness: .7, envMapIntensity: .5 }));
    front.castShadow = false; front.position.z = .456; g.add(mesh(boxGeo, gloss('#dfe3f0', { roughness: .6, clearcoat: .2, envMapIntensity: .45 })), front); return g;
  });

  const half = new T.SphereGeometry(.26, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), tube = new T.CylinderGeometry(.26, .26, .34, 28, 1, true);
  function capsule(c) {
    const g = new T.Group();
    [['#ffffff', 1], [c, -1]].forEach(([k, d]) => { const m = gloss(k), a = mesh(half, m), b = mesh(tube, m); a.position.y = d * .34; a.rotation.x = d > 0 ? 0 : Math.PI; b.position.y = d * .17; g.add(a, b); });
    return g;
  }
  const discGeo = puff(round2d(.3), .06, .07);
  const slot = new T.BoxGeometry(.5, .025, .02), slotMat = gloss('#b9bfd4');
  const tablet = () => { const g = new T.Group(); g.add(mesh(discGeo, gloss('#ffffff'))); [1, -1].forEach(d => { const s = mesh(slot, slotMat, false); s.position.z = d * .1; g.add(s); }); return g; };
  const HUES = ['#e2562f', '#17728f', '#ffd27a', '#7a3fa0'];
  const pills = Array.from({ length: 16 }, (_, i) => {
    const m = i % 3 ? capsule(HUES[i % 4]) : tablet(), a = i * 2.4, r = 3 + (i % 4) * .42;
    m.userData = { home: [Math.cos(a) * r * 1.05, Math.sin(a) * r * .95, -1.4 + (i % 4) * .6], spin: .25 + (i % 5) * .09, ph: i * 1.7 }; m.traverse(o => { o.castShadow = o.receiveShadow = false; }); return m;
  });
  const rig = new T.Group(); rig.add(...marks, ...boxes, ...pills); scene.add(rig);

  const burst = Array.from({ length: 22 }, (_, i) => { const m = i % 4 ? capsule(HUES[i % 4]) : tablet(); m.scale.setScalar(.6); m.visible = false; rig.add(m); return m; });
  const floorMat = new T.ShadowMaterial({ opacity: 0 }), floor = new T.Mesh(new T.PlaneGeometry(60, 30), floorMat); floor.rotation.x = -Math.PI / 2; floor.position.y = -1.42; floor.receiveShadow = true; rig.add(floor);

  // Sky: a sun that sets and returns as a crescent moon (a sky-coloured disc slides across it), clouds, stars.
  const sun = new T.Mesh(new T.CircleGeometry(1.5, 64), new T.MeshBasicMaterial()), bite = new T.Mesh(new T.CircleGeometry(1.45, 64), new T.MeshBasicMaterial());
  sun.position.z = -9; bite.position.z = -8.95; scene.add(sun, bite);
  const cloudMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: .9 }), ball = new T.SphereGeometry(1, 24, 18);
  const clouds = [[-.72, .8, .85, -.95, -.12], [.9, .3, .8, 1, .1], [-.45, -.9, .8, .5, -.92]].map(([x, y, s, nx, ny]) => { const g = new T.Group(); [[0, 0, .75], [.85, -.12, .55], [-.85, -.15, .5], [.35, .35, .5]].forEach(([a, b, r]) => { const m = new T.Mesh(ball, cloudMat); m.position.set(a, b, 0); m.scale.setScalar(r); g.add(m); }); g.userData = { wide: [x, y], narrow: [nx, ny], s }; g.position.z = -7; scene.add(g); return g; });
  const dots = new Float32Array(360); for (let i = 0; i < 120; i++) { dots[i * 3] = ((i * 73) % 120 / 60 - 1) * 14; dots[i * 3 + 1] = ((i * 37) % 120 / 60 - 1) * 8; dots[i * 3 + 2] = -10; }
  const starGeo = new T.BufferGeometry(); starGeo.setAttribute('position', new T.BufferAttribute(dots, 3));
  const starMat = new T.PointsMaterial({ color: '#ffffff', size: .07, transparent: true, opacity: 0 }); scene.add(new T.Points(starGeo, starMat));

  // Poses per time of day: [x, y, z, rotX, rotY, rotZ, scale]
  const X = [-2.35, 0, 2.35];
  const markPose = [
    [[-1.5, 1.15, .2, -.25, .5, .1, 1.35], [-1.5, 17, 1, 1, 3, 1, 1], [X[0], .05, .6, 0, 0, 0, .46], [X[0], .05, .6, 0, 0, 0, .46]],
    [[1.55, .75, -.4, -.15, -.45, -.12, 1.4], [.5, 18, 1, 1, -3, 1, 1], [X[1], .05, .6, 0, 0, 0, .46], [X[1], .05, .6, 0, 0, 0, .46]],
    [[-.15, -1.35, 1, .3, -.5, .28, 1.3], [2, 17.5, 1, -1, 3, 1, 1], [X[2], .05, .6, 0, 0, 0, .46], [X[2], .05, .6, 0, 0, 0, .46]]];
  const boxPose = X.map((x, i) => [[x, -7 - i, 0, .5, 1.5, 0, 1], [x * .93, 0, i === 1 ? .5 : -.2, 0, [.5, -.15, -.5][i], 0, 1], [x, 0, 0, 0, 0, 0, 1], [x, 0, 0, 0, 0, 0, 1]]);
  const pose = (o, list, p) => { const [i, f] = at(p), a = list[i], b = list[i + 1], v = a.map((n, k) => mix(n, b[k], f)); o.position.set(v[0], v[1], v[2]); o.rotation.set(v[3], v[4], v[5]); o.scale.setScalar(v[6]); };

  let W = 1, H = 1, wide = true, p = progress(), mx = 0, my = 0, tx = 0, ty = 0, live = true, act = null, last = 0;
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, w < 600 ? 1.75 : 2)); gl.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    H = 2 * Math.tan(cam.fov * Math.PI / 360) * cam.position.z; W = H * cam.aspect; wide = w > 860;
  }
  function frame(ms) {
    const t = still ? 0 : ms / 1000, goal = still ? Math.round(progress()) : progress();
    p = still ? goal : p + (goal - p) * (1 - Math.exp(-Math.min(.25, (ms - last) / 1000) * 7)); last = ms; if (Math.abs(goal - p) < .0005) p = goal;
    flat(p); mx += (tx - mx) * .06; my += (ty - my) * .06;
    const night = clamp(p - 2), row = clamp((p - .5) * 2);
    // Rows of boxes are wider than the opening cluster, so they need their own fit.
    const room = wide ? W * .56 : W, s = Math.min(wide ? 1 : .8, room / mix(6.2, 7.6, row));
    rig.scale.setScalar(s); rig.position.set(wide ? W * .21 : 0, wide ? mix(0, -.4, row) : -H * mix(.19, .27, row), 0);
    rig.rotation.set(mix(0, .1, row) + my * .1, mx * .22, 0);
    marks.forEach((m, i) => { pose(m, markPose[i], p); const k = 1 - clamp(p * 2); m.position.y += Math.sin(t * 1.1 + i * 2) * .13 * k; m.rotation.y += Math.sin(t * .7 + i) * .3 * k; m.rotation.x += Math.cos(t * .6 + i) * .15 * k; });
    boxes.forEach((b, i) => pose(b, boxPose[i], p));
    pills.forEach((m, i) => { const u = m.userData, out = 1 + ease(clamp(p * 1.6)) * 3.2; // Keep pills clear of the headline: it is on the left on wide screens and above on narrow ones.
      const hx = wide ? Math.max(u.home[0], -2.75 + (i % 3) * .2) : u.home[0], hy = wide ? u.home[1] : Math.min(u.home[1], 2.5);
      m.position.set(hx * out, hy * out + Math.sin(t * .8 + u.ph) * .16, u.home[2]); m.rotation.set(t * u.spin + u.ph, t * u.spin * .7, u.ph); m.visible = out < 4; });
    if (act) {
      const e = (ms - act.at) / 1000, b = boxes[act.m], k = marks[act.m];
      if (act.right) {
        const hop = Math.sin(clamp(e / .7) * Math.PI) * .8, turn = still ? 0 : ease(clamp(e / .9)) * Math.PI * 2;
        b.position.y += hop; b.rotation.y += turn; k.position.y += hop; k.position.x += Math.sin(turn) * .6; k.position.z = Math.cos(turn) * .6; k.rotation.y += turn;
        burst.forEach((q, i) => { const a = i * 2.4, v = 2 + (i % 5) * .5, d = Math.max(0, e - .25); q.visible = !still && d > 0 && e < 2.2; q.position.set(X[act.m] + Math.cos(a) * v * d * .8, 1.3 + v * 2.2 * d - 5.5 * d * d, .4 + Math.sin(a) * v * d * .8); q.rotation.set(a + d * 6, d * 5, a); });
      } else { const q = still ? 0 : Math.sin(e * 38) * .13 * clamp(1 - e / .5); b.position.x += q; k.position.x += q; }
      if (e > 2.3) { act = null; burst.forEach(q => q.visible = false); }
    }
    floorMat.opacity = .28 * row;
    const sky = blend(SKIES, p), sc = blend(SUNS, p), [si, sf] = at(p), path = [[-.12, .34], [.34, .33], [.3, .02], [.38, .34]], narrow = [[.3, .0], [.3, -.02], [.28, -.06], [.3, -.03]];
    const L = wide ? path : narrow, depth = (cam.position.z + 9) / cam.position.z, sx = mix(L[si][0], L[si + 1][0], sf) * W * depth, sy = mix(L[si][1], L[si + 1][1], sf) * H * depth;
    sun.position.x = sx; sun.position.y = sy; sun.material.color.setRGB(...sc.map(v => v / 255)).convertSRGBToLinear();
    const big = wide ? 1 : .55; sun.scale.setScalar(big); bite.scale.setScalar(big); bite.position.x = sx + mix(3.4, .75, night) * big; bite.position.y = sy + mix(2, .45, night) * big; bite.material.color.setRGB(...sky.map(v => v / 255)).convertSRGBToLinear(); bite.visible = night > .3;
    clouds.forEach((c, i) => { const [cx, cy] = wide ? c.userData.wide : c.userData.narrow; c.scale.setScalar(c.userData.s * (wide ? 1 : .62)); c.position.x = cx * W * .75 + Math.sin(t * .12 + i * 2) * .5; c.position.y = cy * H * .75; });
    cloudMat.color.setRGB(...[1, 1, 1].map((v, i) => mix(v, [.16, .23, .46][i], night)));
    starMat.opacity = night; key.intensity = mix(1.05, .75, night); hemi.intensity = mix(.4, .3, night); gl.toneMappingExposure = 1;
    cam.position.x = mx * .5; cam.lookAt(0, 0, 0);
    gl.render(scene, cam);
    if (live && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  let running = false; const go = () => { if (!running && live && !document.hidden) { running = true; requestAnimationFrame(frame); } };
  const seen = new IntersectionObserver(([e]) => { live = e.isIntersecting; go(); }); seen.observe(story);
  const sized = new ResizeObserver(size); sized.observe(stage);
  document.addEventListener('visibilitychange', go);
  story.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !still) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
  const ray = new T.Raycaster(), hit = e => { const r = gl.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); const o = ray.intersectObjects([...boxes, ...marks], true)[0]?.object; return o ? Math.max(boxes.indexOf(o.parent), marks.indexOf(o)) : -1; };
  story.addEventListener('click', e => { if (p < 2.6 || e.target.closest('button,a')) return; const m = hit(e); if (m >= 0) pick(m); });
  onSort = (m, right) => { act = { m, right, at: performance.now() }; go(); };
  gl.domElement.addEventListener('webglcontextlost', () => { gl.domElement.remove(); live = false; story.classList.add('flat'); });
  size(); go();
}
flat(still ? Math.round(progress()) : progress());
addEventListener('scroll', () => { if (!stage.firstElementChild) flat(still ? Math.round(progress()) : progress()); }, { passive: true });
story.classList.add('flat');
const lib = document.createElement('script'); lib.src = 'three.min.js';
lib.onload = () => { try { build(); story.classList.remove('flat'); } catch (e) { console.warn('3D is not available here:', e.message); stage.replaceChildren(); } };
document.body.append(lib);
}
