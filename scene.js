// The scroll story: one day passes as you scroll (dawn, midday, sunset, night) over a bedside table,
// while a pen draws a mark on each medicine box. Every object is built in code: no models or images to download.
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
  told.textContent = TamgaUI.t(right ? 'right' : 'wrong');
  onSort(m, right);
  if (right) { busy = true; setTimeout(() => { round = (round + 1) % ASK.length; busy = false; ask(); }, 1900); }
}
picks.onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.m); };
ask();

function build() {
  const T = THREE, col = c => new T.Color(c).convertSRGBToLinear(), PI = Math.PI;
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.outputEncoding = T.sRGBEncoding; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
  gl.domElement.setAttribute('aria-hidden', 'true'); stage.append(gl.domElement);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); cam.position.z = 14;

  // Soft studio reflections, made here so no image has to load.
  const room = new T.Scene(); room.background = col('#8f98ad');
  [[0, 7, 2, 9, 6, 5], [-8, 2, 3, 3, 8, 3.4], [8, 1, 4, 2, 7, 2.6], [0, -6, 0, 12, 12, .5]].forEach(([x, y, z, w, h, k]) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(k, k, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); });
  const pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(room, .03).texture; pm.dispose();

  // ---- Materials
  const mat = (c, rough = .5, o) => new T.MeshPhysicalMaterial({ color: col(c), roughness: rough, envMapIntensity: .55, ...o });
  const gloss = (c, o) => mat(c, .26, { clearcoat: 1, clearcoatRoughness: .1, envMapIntensity: .6, ...o });
  const metal = (c, rough = .28) => new T.MeshStandardMaterial({ color: col(c), metalness: 1, roughness: rough, envMapIntensity: 1.25 });
  const glass = (c, opacity, o) => mat(c, .05, { transparent: true, opacity, depthWrite: false, side: T.DoubleSide, clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3, ...o });
  const brass = metal('#e3b25c');

  // ---- Building helpers
  const mesh = (g, m, x = 0, y = 0, z = 0, shadow = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = shadow; return o; };
  const group = (...kids) => { const g = new T.Group(); g.add(...kids); return g; };
  function poly(pts, r) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], to = q => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + (q[0] - p[0]) * r / d, p[1] + (q[1] - p[1]) * r / d]; };
      const u = to(a), v = to(b); i ? s.lineTo(...u) : s.moveTo(...u); s.quadraticCurveTo(p[0], p[1], ...v);
    });
    s.closePath(); return s;
  }
  const rect = (w, h, r) => poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], r);
  const disc = (r, f = () => 1, n = 72) => new T.Shape(Array.from({ length: n }, (_, i) => { const a = i / n * PI * 2; return new T.Vector2(Math.cos(a) * r * f(a), Math.sin(a) * r * f(a)); }));
  const puff = (shape, depth, b, seg = 8) => { const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: seg, curveSegments: 20 }); g.center(); return g; };
  const block = (w, h, d, b = .04) => puff(rect(w, h, Math.max(b, .03)), d - b * 2, b, 4);
  const turn = (pts, seg = 56) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), seg);
  const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };
  // Writing that cannot be read, which is how a label looks to someone who cannot read it.
  const squig = (c, x0, y, w, t, color) => { c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = t; c.beginPath(); for (let x = 0; x < w; x += 2) { if (Math.sin(x * .047 + y) > .93) { c.stroke(); c.beginPath(); continue; } c.lineTo(x0 + x, y + Math.sin(x * 1.9 / t) * t * .95 + Math.sin(x * .7 / t + y) * t * .7); } c.stroke(); };
  const soft = canvas(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(40,18,10,.75)'); g.addColorStop(.55, 'rgba(40,18,10,.3)'); g.addColorStop(1, 'rgba(40,18,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const under = (w, d) => { const o = mesh(new T.PlaneGeometry(w, d), new T.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false }), 0, .012, 0, false); o.rotation.x = -PI / 2; o.renderOrder = -1; return o; };

  // ---- The three marks: enamel with a raised rim, same shapes and colours as on every card
  const SHAPES = [disc(.8), poly([[-.95, -.78], [.95, -.78], [0, .88]], .2), rect(1.45, 1.45, .2)];
  const TINT = ['#c43f1c', '#17728f', '#7a3fa0'], LIGHT = ['#e8633c', '#2b9abd', '#9d5fc6'];
  const inner = [disc(.6), poly([[-.62, -.6], [.62, -.6], [0, .5]], .13), rect(1.08, 1.08, .13)];
  const marks = SHAPES.map((s, i) => { const f = mesh(puff(inner[i], .1, .07), gloss(LIGHT[i]), 0, i === 1 ? -.06 : 0, .24), b = f.clone(); b.position.z = -.24; return group(mesh(puff(s, .16, .2, 12), gloss(TINT[i])), f, b); });

  // ---- Pills
  const cap = r => turn([[0, .52], ...Array.from({ length: 9 }, (_, i) => { const a = PI / 2 - i / 8 * PI / 2; return [Math.cos(a) * r, .27 + Math.sin(a) * r]; }), [r, -.03], [r - .025, -.045]], 28);
  const capA = cap(.255), capB = cap(.235), bead = new T.SphereGeometry(.045, 8, 6);
  const HUES = ['#e2562f', '#17728f', '#f5b83d', '#7a3fa0'], half = {}, pure = gloss('#ffffff');
  HUES.forEach(h => half[h] = gloss(h));
  const clear = glass('#ffffff', .3), beadMat = HUES.map(h => mat(h, .4));
  function capsule(i, filled) {
    const a = mesh(capA, half[HUES[i % 4]]), b = mesh(capB, filled ? clear : pure); b.rotation.x = PI; const g = group(a, b);
    if (filled) { const m = new T.InstancedMesh(bead, beadMat[(i + 1) % 4], 34), o = new T.Object3D(); for (let k = 0; k < 34; k++) { const r = .17 * Math.sqrt((k * .618) % 1), t = k * 2.4; o.position.set(Math.cos(t) * r, -.06 - (k / 34) * .32, Math.sin(t) * r); o.updateMatrix(); m.setMatrixAt(k, o.matrix); } g.add(m); }
    return g;
  }
  const tabGeo = turn([[0, .1], [.2, .1], [.27, .075], [.3, .04], [.3, -.04], [.27, -.075], [.2, -.1], [0, -.1]], 40), groove = new T.CylinderGeometry(.018, .018, .44, 8), grooveMat = mat('#aab0c4', .8);
  const tablet = (c = '#ffffff') => { const s = mesh(groove, grooveMat, 0, .096, 0, false); s.rotation.z = PI / 2; return group(mesh(tabGeo, c === '#ffffff' ? pure : gloss(c)), s); };

  // ---- Medicine boxes. Identical on purpose.
  const BW = 1.36, BH = 1.92, BD = .62;
  const front = canvas(544, 768, (c, w, h) => {
    c.fillStyle = '#fbfcff'; c.fillRect(0, 0, w, h);
    squig(c, 48, 82, 330, 13, '#2b3f78'); squig(c, 48, 140, 210, 7, '#7a86ab');
    c.fillStyle = '#2f79bd'; c.beginPath(); c.moveTo(0, 640); c.bezierCurveTo(170, 560, 330, 700, w, 590); c.lineTo(w, h); c.lineTo(0, h); c.fill();
    c.fillStyle = '#79b8e6'; c.beginPath(); c.moveTo(0, 625); c.bezierCurveTo(170, 545, 330, 690, w, 570); c.lineTo(w, 596); c.bezierCurveTo(330, 710, 170, 570, 0, 648); c.fill();
    squig(c, 48, 700, 200, 6, '#ffffff'); squig(c, 48, 730, 150, 5, '#cfe4f7');
    c.strokeStyle = '#b8c3dc'; c.lineWidth = 5; c.beginPath(); c.arc(470, 110, 34, 0, 7); c.stroke(); c.beginPath(); c.moveTo(470, 88); c.lineTo(470, 132); c.moveTo(448, 110); c.lineTo(492, 110); c.stroke();
  });
  const side = canvas(248, 768, (c, w, h) => {
    c.fillStyle = '#f1f4fb'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f79bd'; c.fillRect(0, 590, w, h);
    for (let y = 70; y < 330; y += 27) squig(c, 30, y, 188 - (y * 7 % 50), 3.4, '#8791b3');
    c.fillStyle = '#fff'; c.fillRect(30, 400, 188, 130); c.fillStyle = '#17204a'; for (let x = 42, i = 0; x < 204; i++) { const t = 2 + (i * 7 % 5); c.fillRect(x, 412, t, 92); x += t + 3 + (i * 5 % 4); }
  });
  const lidTex = canvas(544, 248, (c, w, h) => { c.fillStyle = '#eef2fa'; c.fillRect(0, 0, w, h); squig(c, 60, 124, 300, 9, '#2b3f78'); c.strokeStyle = '#c3cbe0'; c.lineWidth = 4; c.strokeRect(10, 10, w - 20, h - 20); });
  const paper = (map, o) => mat('#ffffff', .55, { map, clearcoat: .35, clearcoatRoughness: .35, envMapIntensity: .4, ...o });
  const boxGeo = block(BW, BH, BD, .025), white = mat('#f4f6fc', .6, { envMapIntensity: .4 }), frontMat = paper(front), sideMat = paper(side), lidMat = paper(lidTex);
  const path2d = SHAPES.map(s => { const g = s.getSpacedPoints(90).map((p, i) => new T.Vector3(p.x * .58 + Math.sin(i * .45) * .004, p.y * .58 + Math.cos(i * .33) * .004, 0)); g.pop(); return new T.CatmullRomCurve3(g, true); });
  const boxes = SHAPES.map((s, i) => {
    const g = group(mesh(boxGeo, white, 0, BH / 2, 0)), add = (w, h, m, x, y, z, ry) => { const o = mesh(new T.PlaneGeometry(w, h), m, x, y, z); o.castShadow = false; o.rotation.y = ry; g.add(o); };
    add(BW - .03, BH - .03, frontMat, 0, BH / 2, BD / 2 + .003, 0); add(BD - .03, BH - .03, sideMat, BW / 2 + .003, BH / 2, 0, PI / 2); add(BD - .03, BH - .03, sideMat, -BW / 2 - .003, BH / 2, 0, -PI / 2);
    const dark = mesh(new T.PlaneGeometry(BW - .08, BD - .08), new T.MeshBasicMaterial({ color: col('#3c4668') }), 0, BH + .003, 0, false); dark.rotation.x = -PI / 2;
    const flap = mesh(block(BW - .02, BD, .03, .008), white), print = mesh(new T.PlaneGeometry(BW - .05, BD - .04), lidMat, 0, 0, .018); flap.add(print); flap.rotation.x = -PI / 2; flap.position.set(0, .018, BD / 2);
    const lid = group(flap), shade = under(BW * 1.7, BD * 2.6); lid.position.set(0, BH, -BD / 2);
    // The mark: an ink line drawn by the pen, then filled in.
    const ink = mesh(new T.TubeGeometry(path2d[i], 220, .042, 8, true), gloss(TINT[i], { roughness: .4, clearcoat: .5 }), 0, BH * .5, BD / 2 + .018), fill = mesh(puff(s, .02, .05, 6), gloss(TINT[i]), 0, BH * .5, BD / 2 + .03);
    ink.scale.z = .5; ink.castShadow = false; g.add(dark, lid, ink, fill, shade); g.userData = { lid, ink, fill, shade }; return g;
  });

  // ---- Blister pack
  const foil = metal('#cdd4e0', .34), plastic = glass('#ffffff', .13, { side: T.FrontSide, envMapIntensity: .8 }), bubble = turn([[0, .56], ...Array.from({ length: 8 }, (_, i) => { const a = PI / 2 - i / 7 * PI / 2; return [Math.cos(a) * .32, .26 + Math.sin(a) * .32]; }), ...Array.from({ length: 8 }, (_, i) => { const a = -i / 7 * PI / 2; return [Math.cos(a) * .32, -.26 + Math.sin(a) * .32]; })], 28);
  function blister(gone = 0) {
    const g = group(mesh(puff(rect(1.16, 1.66, .12), .012, .012, 3), foil));
    for (let k = 0; k < 8; k++) {
      const x = k % 2 ? .27 : -.27, y = .57 - (k >> 1) * .38, d = mesh(bubble, plastic, x, y, .05, false); d.rotation.z = PI / 2; d.scale.set(.52, .72, .55); g.add(d);
      if (k < 8 - gone) { const c = capsule(0); c.scale.setScalar(.62); c.rotation.z = PI / 2; c.position.set(x, y, .1); g.add(c); } else { const o = mesh(new T.CircleGeometry(.09, 9), new T.MeshBasicMaterial({ color: col('#5b6377') }), x, y, .02, false); o.scale.x = 2; g.add(o); }
    }
    return g;
  }
  const pack = blister(2), prize = blister(); prize.visible = false;

  // ---- Amber pill bottle
  const bottle = (() => {
    const wrap = canvas(1024, 256, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#2f79bd'; c.fillRect(0, 0, w, 46); [[84, 9, 420], [122, 5, 520], [150, 5, 470], [178, 5, 500], [206, 5, 300]].forEach(([y, t, l]) => squig(c, 240, y, l, t, t > 6 ? '#2b3f78' : '#8791b3')); });
    const shell = mesh(turn([[0, .02], [.55, .02], [.62, .06], [.64, .13], [.64, 1.36], [.6, 1.47], [.52, 1.54], [.52, 1.72]]), glass('#e8780c', .62, { envMapIntensity: .9 }), 0, 0, 0);
    const band = mesh(new T.CylinderGeometry(.648, .648, .78, 48, 1, true, -2.1, 4.2), paper(wrap, { side: T.DoubleSide }), 0, .8, 0);
    const ribs = mesh(puff(disc(.63, a => 1 + Math.sin(a * 40) * .016, 240), .34, .05, 4), mat('#ffffff', .35, { clearcoat: .6 }), 0, 1.86, 0); ribs.rotation.x = PI / 2;
    const top = mesh(new T.TorusGeometry(.4, .022, 10, 48), mat('#dfe5f2', .4), 0, 2.085, 0); top.rotation.x = PI / 2;
    const g = group(shell, band, ribs, top, under(2.1, 2.1));
    for (let k = 0; k < 20; k++) { const o = k % 3 ? tablet(['#ffffff', '#ffd9a8'][k % 2]) : capsule(0), a = k * 2.4, r = .34 * Math.sqrt((k * .618) % 1); o.scale.setScalar(.6); o.position.set(Math.cos(a) * r, .16 + (k / 20) * 1.02, Math.sin(a) * r); o.rotation.set(k, k * 1.7, k * .6); g.add(o); }
    return g;
  })();

  // ---- Glass of water
  const tumbler = group(mesh(turn([[0, .03], [.38, .03], [.42, .08], [.5, 1.3], [.47, 1.3], [.4, .14], [0, .12]]), glass('#e8f6ff', .16, { envMapIntensity: .9 })), mesh(turn([[0, .13], [.395, .14], [.45, .95], [0, .95]]), glass('#58b4ea', .42, { side: T.FrontSide, envMapIntensity: .5 }), 0, 0, 0, false), under(1.4, 1.4));

  // ---- Alarm clock on two books. Its hands follow the scroll through the day.
  const dial = canvas(512, 512, (c) => { c.fillStyle = '#fffaf0'; c.fillRect(0, 0, 512, 512); c.translate(256, 256); for (let i = 0; i < 60; i++) { c.fillStyle = i % 5 ? '#b9b3a8' : '#17204a'; c.fillRect(i % 5 ? -2 : -7, -232, i % 5 ? 4 : 14, i % 5 ? 14 : 40); c.rotate(PI / 30); } });
  const hourHand = group(mesh(block(.07, .32, .03, .01), mat('#17204a', .4), 0, .13, 0)), minuteHand = group(mesh(block(.045, .46, .03, .01), mat('#17204a', .4), 0, .2, .035));
  const clock = (() => {
    const shell = gloss('#e2562f'), face = mesh(new T.CircleGeometry(.55, 48), new T.MeshStandardMaterial({ map: dial, roughness: .6, envMapIntensity: .4 }), 0, 0, .226), rim = mesh(new T.TorusGeometry(.575, .05, 14, 56), brass, 0, 0, .22), pin = mesh(new T.SphereGeometry(.05, 16, 12), brass, 0, 0, .3);
    hourHand.position.z = minuteHand.position.z = .25;
    const g = group(mesh(puff(disc(.66), .26, .09), shell), face, rim, pin, hourHand, minuteHand);
    [-1, 1].forEach(d => { const bell = mesh(new T.SphereGeometry(.24, 28, 14, 0, PI * 2, 0, PI / 2), brass, d * .42, .62, 0); bell.rotation.z = -d * .62; const leg = mesh(new T.CylinderGeometry(.05, .035, .3, 14), brass, d * .44, -.66, 0); leg.rotation.z = d * .5; g.add(bell, leg); });
    const loop = mesh(new T.TorusGeometry(.2, .03, 10, 28, PI), brass, 0, .78, 0), arm = mesh(new T.SphereGeometry(.06, 14, 10), brass, 0, .8, 0); g.add(loop, arm); return g;
  })();
  const book = (w, d, h, c) => group(mesh(block(w, h, d, .03), mat(c, .6)), mesh(new T.BoxGeometry(w - .02, h - .1, d - .02), mat('#fff6e4', .9), .035, 0, .035));
  const desk = (() => { const a = book(1.75, 1.15, .26, '#17728f'), b = book(1.5, 1.05, .22, '#f5b83d'); a.position.y = .13; b.position.y = .37; b.rotation.y = .22; clock.position.y = 1.23; clock.rotation.y = -.32; return group(a, b, clock, under(2.5, 1.9)); })();

  // ---- Lamp
  const shadeMat = new T.MeshStandardMaterial({ color: col('#fff0d6'), roughness: .9, side: T.DoubleSide, envMapIntensity: .5, emissive: col('#ffb74d'), emissiveIntensity: 0 }), bulb = new T.PointLight('#ffc070', 0, 9, 1.6), bulbMat = new T.MeshBasicMaterial({ color: '#fff' });
  const glowTex = canvas(128, 128, c => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const halo = (c, s) => { const o = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col(c), transparent: true, depthWrite: false, opacity: 0 })); o.scale.setScalar(s); return o; };
  const lampGlow = halo('#ffc46b', 5.5); lampGlow.position.y = 2.75; bulb.position.set(0, 2.35, .5);
  const trim = y => r => { const o = mesh(new T.TorusGeometry(r, .025, 8, 56), brass, 0, y, 0); o.rotation.x = PI / 2; return o; };
  const lamp = group(mesh(turn([[0, 0], [.56, 0], [.6, .05], [.56, .12], [.2, .18], [.09, .3], [.06, .42], [0, .42]]), gloss('#243a7a')), mesh(new T.CylinderGeometry(.045, .045, 2.1, 16), brass, 0, 1.4, 0), mesh(new T.SphereGeometry(.13, 20, 14), brass, 0, .5, 0), mesh(turn([[.88, 2.15], [.5, 3.25]]), shadeMat), trim(2.15)(.88), trim(3.25)(.5), mesh(new T.SphereGeometry(.17, 18, 14), bulbMat, 0, 2.55, 0, false), lampGlow, bulb, under(1.9, 1.9));

  // ---- Plant
  const plant = (() => {
    const g = group(mesh(turn([[0, 0], [.36, 0], [.4, .04], [.5, .72], [.55, .74], [.55, .86], [.49, .87], [.47, .78], [0, .76]]), mat('#f3ede2', .45, { clearcoat: .5 })), mesh(new T.CylinderGeometry(.47, .47, .03, 32), mat('#4a3020', 1), 0, .78, 0), under(1.6, 1.6));
    const leaf = new T.SphereGeometry(.3, 22, 12); leaf.scale(1, .1, 1.08); const greens = ['#3f9a55', '#2f7d45', '#58b368'].map(c => mat(c, .38, { clearcoat: .5 }));
    for (let i = 0; i < 19; i++) { // Round leaves on thin stems, facing outward and up like a pilea.
      const a = i * 2.4, u = Math.sqrt((i + .5) / 19), r = .12 + u * .82, y = 2.15 - u * u * .85 + (i % 3) * .07, tip = new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
      const stem = mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(Math.cos(a) * .06, .78, Math.sin(a) * .06), new T.Vector3(tip.x * .25, y * .92, tip.z * .25), tip), 10, .02, 6), greens[1]), l = mesh(leaf, greens[i % 3]);
      l.position.copy(tip); l.scale.setScalar(.7 + (i % 4) * .09); l.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(Math.cos(a) * u * .75, 1, Math.sin(a) * u * .75 + .55).normalize()); g.add(stem, l);
    }
    return g;
  })();

  // ---- Bedside table
  const wood = canvas(1024, 1024, (c, w) => {
    c.fillStyle = '#c98d55'; c.fillRect(0, 0, w, w);
    for (let k = 0; k < 4; k++) { c.fillStyle = ['#c4854c', '#d09762', '#c08249', '#cc9159'][k]; c.fillRect(0, k * 256, w, 256); }
    for (let i = 0; i < 170; i++) { const y = i * 6.03, plank = y >> 8, k = Math.sin(i * 12.99) * 43758 % 1; c.strokeStyle = `rgba(110,62,26,${.08 + Math.abs(k) * .2})`; c.lineWidth = 1 + Math.abs(k) * 2.2; c.beginPath(); for (let x = 0; x <= w; x += 16) c.lineTo(x, y + Math.sin(x * .005 + plank * 2 + i * .04) * 9 + Math.sin(x * .013 + i * .1) * 3); c.stroke(); }
    c.fillStyle = 'rgba(84,44,16,.55)'; for (let k = 1; k < 4; k++) c.fillRect(0, k * 256 - 1.5, w, 3);
  });
  wood.wrapS = wood.wrapT = T.RepeatWrapping; wood.repeat.set(1 / 7.4, 1 / 7.4); wood.offset.set(.5, .5);
  const Y0 = -1.45, R = 3.62, top = mesh(puff(disc(R, () => 1, 128), .1, .1), mat('#ffffff', .42, { map: wood, clearcoat: .55, clearcoatRoughness: .25, envMapIntensity: .5 }), 0, -.15, 0), legMat = mat('#a9683a', .5, { clearcoat: .4 });
  top.rotation.x = -PI / 2; const table = group(top, mesh(new T.CylinderGeometry(R - .5, R - .7, .22, 64), legMat, 0, -.4, 0));
  [.5, 2.6, 4.7].forEach(a => { const l = mesh(new T.CylinderGeometry(.17, .09, 4, 20), legMat, Math.cos(a) * 2.35, -2.4, Math.sin(a) * 2.35); l.rotation.set(Math.sin(a) * .16, 0, -Math.cos(a) * -.16); table.add(l); }); table.position.y = Y0;

  // ---- The pen that draws the marks. Its tip is the origin.
  const penInk = gloss(TINT[0]), pen = group(mesh(turn([[0, 0], [.035, .02], [.05, .12], [.05, .2]], 16), penInk), mesh(turn([[.05, .18], [.1, .22], [.15, .45], [.17, .5]], 28), mat('#e9edf7', .35)), mesh(turn([[.17, .5], [.185, .52], [.185, 2.2], [.16, 2.28], [0, 2.28]], 32), gloss('#243a7a')), mesh(turn([[.19, 1.95], [.19, 2.3], [.16, 2.34], [0, 2.34]], 32), penInk), mesh(new T.CylinderGeometry(.187, .187, .5, 32, 1, true), paper(canvas(512, 128, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); squig(c, 40, 64, 420, 10, '#243a7a'); })), 0, 1.25, 0));

  const pills = [[-2.6, 2.75, -1], [-.3, 3.45, -1.2], [1.38, 1.72, -1], [3.3, 1.35, -.6], [3.25, 3.35, -1.5]].map((home, i) => {
    const m = i === 1 || i === 3 ? tablet(i === 1 ? '#ffffff' : '#ffe0b0') : capsule(i, i !== 4);
    m.userData = { home, spin: .22 + i * .06, ph: i * 1.7 }; m.traverse(o => { o.castShadow = o.receiveShadow = false; }); return m;
  });
  const loose = [[-.62, 2.2, 0], [.12, 2.55, 1], [-1.15, 2.8, 5]].map(([x, z, k]) => { const o = k === 1 ? tablet() : capsule(k, k === 5); o.position.set(x, Y0 + (k === 1 ? .09 : .2), z); o.rotation.set(0, k, k === 1 ? 0 : PI / 2); o.scale.setScalar(.8); return o; });
  const burst = Array.from({ length: 22 }, (_, i) => { const m = i % 4 ? capsule(i, i % 5 === 0) : tablet(); m.scale.setScalar(.55); m.visible = false; return m; });
  // Small things inside other things cast no shadow of their own: fewer draws on phones.
  [bottle, pack, prize].forEach(g => g.children.forEach(c => { if (c.isGroup) c.traverse(o => { o.castShadow = false; }); }));
  const rig = group(table, lamp, desk, plant, bottle, tumbler, pack, prize, pen, ...marks, ...boxes, ...pills, ...loose, ...burst); scene.add(rig);

  // ---- Sky
  const hemi = new T.HemisphereLight('#ffffff', '#d9a878', .35), key = new T.DirectionalLight('#ffffff', 1);
  key.castShadow = true; key.shadow.mapSize.setScalar(innerWidth < 700 ? 1024 : 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .025;
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 }); scene.add(hemi, key);
  const sun = group(mesh(new T.SphereGeometry(1.15, 40, 28), new T.MeshBasicMaterial(), 0, 0, 0, false)), sunGlow = halo('#ffffff', 5.4); sunGlow.material.opacity = .55; sun.add(sunGlow);
  const arc = (cx, r, a, b, n = 36) => Array.from({ length: n }, (_, i) => { const t = a + (b - a) * i / (n - 1); return new T.Vector2(cx + Math.cos(t) * r, Math.sin(t) * r); });
  const moonShape = new T.Shape([...arc(0, 1.3, 1, PI * 2 - 1), ...arc(.62, 1.02, -1.36, -PI * 2 + 1.36).slice(1, -1)]);
  const moon = group(mesh(puff(moonShape, .16, .1), gloss('#ffd77a', { emissive: col('#c98a1e'), emissiveIntensity: .35 }), 0, 0, 0, false)), moonGlow = halo('#ffe3a3', 6); moonGlow.material.opacity = .3; moonGlow.position.z = -.5; moon.add(moonGlow);
  sun.position.z = moon.position.z = -9; scene.add(sun, moon);
  const cloudMat = new T.MeshStandardMaterial({ color: '#ffffff', roughness: 1, envMapIntensity: .95 }), ball = new T.SphereGeometry(1, 28, 20);
  const clouds = [[-.72, .8, .85, -.95, -.12], [.9, .42, .8, 1, .14], [-.62, -.95, .9, -.7, -.3]].map(([x, y, s, nx, ny]) => { const g = new T.Group(); [[0, .05, .78], [.8, -.1, .58], [-.8, -.12, .55], [.38, .42, .56], [-.36, .38, .5], [1.35, -.28, .36], [-1.3, -.28, .34], [.3, -.2, .6]].forEach(([a, b, r], i) => { const m = new T.Mesh(ball, cloudMat); m.position.set(a, b, (i % 3) * .12); m.scale.set(r, r * .92, r); g.add(m); }); g.userData = { wide: [x, y], narrow: [nx, ny], s }; g.position.z = -7; scene.add(g); return g; });
  const starShape = poly(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + i * PI / 5, r = i % 2 ? .46 : 1; return [Math.cos(a) * r, Math.sin(a) * r]; }), .12), starGeo = puff(starShape, .12, .12, 5), starMat = gloss('#ffe3a3', { emissive: col('#e0a030'), emissiveIntensity: .5 });
  const stars = Array.from({ length: 15 }, (_, i) => { const m = new T.Mesh(starGeo, starMat); m.userData = [((i * 73 + 11) % 97 / 97 - .5) * 1.7, ((i * 37 + 40) % 89 / 89) * .8 - .2, .1 + (i % 4) * .035]; m.position.z = -10.5; scene.add(m); return m; });

  // ---- Poses for dawn, midday, sunset and night: [x, y, z, rotX, rotY, rotZ, scale]
  const X = [-1.62, 0, 1.62], FRONT = .55;
  const all = a => [a, a, a, a], hero = (a, b) => [a, b, b, b];
  const moves = [
    [lamp, all([-2.75, Y0, -1.15, 0, .4, 0, 1])], [desk, all([2.72, Y0, -1.1, 0, -.12, 0, 1])], [plant, all([.95, Y0, -1.95, 0, .6, 0, 1.12])],
    [bottle, hero([-.75, Y0, .95, 0, .1, 0, 1.12], [-1.2, Y0, -1.55, 0, .5, 0, 1])],
    [tumbler, hero([2.05, Y0, 1.15, 0, 0, 0, 1], [2.75, Y0, 1.1, 0, 0, 0, .8])],
    [pack, hero([.72, Y0 + .7, 1.35, -.42, -.35, .1, .98], [-2.2, Y0 + .04, 1.95, -PI / 2, 0, .5, .85])],
    ...marks.map((m, i) => [m, hero([[-1.2, 2.3, .6, -.15, .5, .12, .84], [.55, 2.95, .1, -.1, -.35, -.1, .86], [2.15, 2.35, .5, .1, -.5, .2, .8]][i], [i - 1, 9 + i, 1, 2, 4, 1, .8]), i]),
    ...boxes.map((b, i) => [b, [[X[i], 6 + i * .8, FRONT, .5, 1.4 - i, .3, 1], [X[i], Y0, FRONT + [-.15, .25, -.15][i], 0, [.42, -.1, -.42][i], 0, 1], [X[i], Y0, FRONT, 0, 0, 0, 1], [X[i], Y0, FRONT, 0, 0, 0, 1]], i])];
  const pose = (o, list, p, late = 0) => { const i = Math.min(2, Math.floor(p)), f = ease(clamp(((p - i - .2) / .6) * 1.3 - late * .15)), a = list[i], b = list[i + 1], v = a.map((n, k) => mix(n, b[k], f)); o.position.set(v[0], v[1], v[2]); o.rotation.set(v[3], v[4], v[5]); o.scale.setScalar(v[6]); };
  const tip = new T.Vector3(), rest = new T.Vector3(.75, Y0 + .19, 2.35), high = new T.Vector3(3.2, 6, 3);
  const onBox = (i, t, lift) => { path2d[i].getPoint(t % 1, tip); return tip.add(new T.Vector3(X[i], Y0 + BH / 2, FRONT + BD / 2 + .03 + lift)); };
  // Pen and ink are driven by the scroll, so scrolling back un-draws the marks.
  function drawing(p, t) {
    const q = clamp((p - 1.28) / .52) * 3;
    boxes.forEach((b, i) => { const k = clamp(q - i), line = clamp(k / .7), { ink, fill } = b.userData; ink.visible = line > 0; ink.geometry.setDrawRange(0, Math.floor(line * 220) * 48); const f = ease(clamp((k - .7) / .3)); fill.visible = f > 0; fill.scale.set(.58 * f || .001, .58 * f || .001, .8); });
    const i = Math.min(2, Math.floor(q)), k = q - i, come = ease(clamp((p - 1.05) / .23)), leave = ease(clamp((p - 1.8) / .17));
    if (k <= .7) onBox(i, k / .7, 0); else { const u = ease((k - .7) / .3), a = onBox(i, 1, .0).clone(); onBox(Math.min(2, i + 1), 0, 0).lerp(a, 1 - u); tip.z += Math.sin(u * PI) * .4; }
    const at = tip.clone().lerp(high, 1 - come).lerp(rest, leave);
    pen.position.copy(at); pen.rotation.set(mix(.62, PI / 2 - .02, leave), 0, mix(-.55 + Math.sin(q * 9) * .05, -1.15, leave)); pen.visible = come > 0; penInk.color.copy(col(TINT[i]));
  }

  const LIGHTS = { pos: [[-6, 6, 7], [-1.5, 9, 6], [6.5, 4.6, 6], [3, 8, 6]], tone: ['#ffe2b0', '#ffffff', '#ffb27a', '#8ea6ff'], key: [1.05, .92, 1.1, .62], hemi: [.42, .4, .4, .36] };
  let quality = 1, slow = 0, W = 1, H = 1, wide = true, p = progress(), mx = 0, my = 0, tx = 0, ty = 0, live = true, act = null, last = 0;
  function size() {
    const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, w < 600 ? 1.75 : 2) * quality); gl.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    H = 2 * Math.tan(cam.fov * PI / 360) * cam.position.z; W = H * cam.aspect; wide = w > 860;
  }
  const flip = () => document.documentElement.dir === 'rtl' ? -1 : 1;   // the words move to the right, so the table moves to the left
  const rgb = (c, v) => c.setRGB(...v.map(n => n / 255)).convertSRGBToLinear();
  function frame(ms) {
    // On a slow device, draw fewer pixels rather than stutter.
    const took = ms - last; if (took > 34 && took < 250) { if (++slow > 45 && quality > .5) { quality -= .2; slow = 0; size(); } } else slow = Math.max(0, slow - 1);
    const t = still ? 0 : ms / 1000, goal = still ? Math.round(progress()) : progress();
    p = still ? goal : p + (goal - p) * (1 - Math.exp(-Math.min(.25, (ms - last) / 1000) * 7)); last = ms; if (Math.abs(goal - p) < .0005) p = goal;
    flat(p); mx += (tx - mx) * .06; my += (ty - my) * .06;
    const night = clamp(p - 2), row = clamp((p - .3) * 1.6), [si, sf] = at(p), step = list => mix(list[si], list[si + 1], sf);
    const s = wide ? Math.min(1.02, W * .55 / 7.3) : Math.min(1, W / mix(5.6, 5.1, row));
    rig.scale.setScalar(s); rig.position.set(wide ? W * .235 * flip() : 0, wide ? -.75 : -H * .235, 0); rig.rotation.set(.2 + my * .06, mx * .16 + (wide ? -.1 : 0) * (1 - row), 0);
    moves.forEach(([o, list, late]) => pose(o, list, p, late));
    const k0 = 1 - clamp(p * 2);
    marks.forEach((m, i) => { m.position.y += Math.sin(t * 1.1 + i * 2) * .1 * k0; m.rotation.y += Math.sin(t * .7 + i) * .28 * k0; m.rotation.x += Math.cos(t * .6 + i) * .12 * k0; m.visible = m.position.y < 7; });
    boxes.forEach(b => { b.visible = b.position.y < 5.5; b.userData.lid.rotation.x = 0; b.userData.shade.visible = Math.abs(b.position.y - Y0) < .3; });
    drawing(p, t);
    const away = 1 + ease(clamp(p * 1.6)) * 3.2;
    pills.forEach(m => { const { home: [x, y, z], spin, ph } = m.userData; m.position.set(x * away * (wide ? 1 : .8), y * away + Math.sin(t * .8 + ph) * .14, z); m.rotation.set(t * spin + ph, t * spin * .7, ph); m.scale.setScalar(.85); m.visible = away < 3.6; });
    // Clock hands: 7:00, 12:30, 18:30, 22:00
    const hours = step([7, 12.5, 18.5, 22]); hourHand.rotation.z = -hours / 12 * PI * 2; minuteHand.rotation.z = -hours * PI * 2;
    clock.rotation.z = 0; prize.visible = false;
    if (act) {
      const e = (ms - act.at) / 1000, b = boxes[act.m];
      if (act.right) {
        const openUp = still ? 1 : ease(clamp(e / .35)) * (1 - ease(clamp((e - 1.75) / .4)));
        b.position.y += Math.sin(clamp(e / .4) * PI) * .3; b.userData.lid.rotation.x = -openUp * 2.1;
        prize.visible = openUp > .05; prize.scale.setScalar(.8); prize.position.set(X[act.m], Y0 + mix(1.0, 2.35, openUp), FRONT); prize.rotation.set(0, still ? 0 : Math.sin(e * 3) * .5 * openUp, 0);
        burst.forEach((q, i) => { const a = i * 2.4, v = 2 + (i % 5) * .5, d = Math.max(0, e - .2); q.visible = !still && d > 0 && e < 2; q.position.set(X[act.m] + Math.cos(a) * v * d * .7, Y0 + BH + v * 2.1 * d - 5.2 * d * d, FRONT + Math.sin(a) * v * d * .7); if (q.position.y < Y0 + .15 && Math.hypot(q.position.x, q.position.z) < R) q.position.y = Y0 + .15; q.rotation.set(a + d * 6, d * 5, a); });
        clock.rotation.z = still ? 0 : Math.sin(e * 45) * .05 * clamp(1.2 - e);
      } else b.position.x += still ? 0 : Math.sin(e * 38) * .11 * clamp(1 - e / .5);
      if (e > 2.3) { act = null; burst.forEach(q => q.visible = false); }
    }
    // Light swings across the table as the day passes, then the lamp takes over.
    key.position.set(...[0, 1, 2].map(k => mix(LIGHTS.pos[si][k], LIGHTS.pos[si + 1][k], sf))); rgb(key.color, blend(LIGHTS.tone, p)); key.intensity = step(LIGHTS.key); hemi.intensity = step(LIGHTS.hemi);
    const lit = ease(clamp((p - 2.25) / .4)); bulb.intensity = lit * 2.2; shadeMat.emissiveIntensity = lit * .75; lampGlow.material.opacity = lit * .55; bulbMat.color.setRGB(1, mix(.95, .85, lit), mix(.9, .55, lit));
    const L = wide ? [[-.16, .3], [.2, .36], [.36, .2], [.4, -.7]] : [[.28, .02], [.3, .03], [.3, -.02], [.3, -.9]], deep = 23 / 14, big = wide ? 1.1 : .55;
    const along = k => mix(L[si][k], L[si + 1][k], sf);
    sun.position.x = along(0) * W * deep * (wide ? flip() : 1); sun.position.y = along(1) * H * deep; rgb(sun.children[0].material.color, blend(SUNS, p)); rgb(sunGlow.material.color, blend(SUNS, p)); sun.scale.setScalar(big);
    const up = ease(clamp((p - 2.3) / .5)); moon.visible = up > 0; moon.position.x = (wide ? .34 * flip() : .32) * W * deep; moon.position.y = mix(.75, wide ? .36 : -.03, up) * H * deep; moon.scale.setScalar(big); moon.rotation.set(0, Math.sin(t * .5) * .3, .45);
    stars.forEach((m, i) => { const [x, y, r] = m.userData; m.visible = night > .2; m.position.x = (wide ? (.42 + x * .45) * flip() : x * .8) * W; m.position.y = wide ? y * H * .8 : (.05 - (y + .2) * .22) * H; m.scale.setScalar(r * up * (wide ? 1 : .7) * (1 + Math.sin(t * 1.5 + i) * .15) || .001); m.rotation.set(0, Math.sin(t * .6 + i) * .6, i); });
    clouds.forEach((c, i) => { const [cx, cy] = wide ? c.userData.wide : c.userData.narrow; c.scale.setScalar(c.userData.s * (wide ? 1 : .6)); c.position.x = cx * W * .75 + Math.sin(t * .12 + i * 2) * .5; c.position.y = cy * H * .75; });
    cloudMat.color.setRGB(...[1, 1, 1].map((v, i) => mix(v, [.16, .23, .46][i], night)));
    cam.position.x = mx * .4; cam.lookAt(0, 0, 0);
    gl.render(scene, cam);
    if (live && !document.hidden) requestAnimationFrame(frame); else running = false;
  }
  let running = false; const go = () => { if (!running && live && !document.hidden) { running = true; requestAnimationFrame(frame); } };
  const seen = new IntersectionObserver(([e]) => { live = e.isIntersecting; go(); }); seen.observe(story);
  const sized = new ResizeObserver(size); sized.observe(stage);
  document.addEventListener('visibilitychange', go);
  story.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && !still) { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; } });
  const ray = new T.Raycaster(), hit = e => { const r = gl.domElement.getBoundingClientRect(); ray.setFromCamera({ x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }, cam); let o = ray.intersectObjects(boxes, true)[0]?.object; while (o && !boxes.includes(o)) o = o.parent; return boxes.indexOf(o); };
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
