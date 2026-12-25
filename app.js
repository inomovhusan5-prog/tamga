{
const T = Tamga, $ = id => document.getElementById(id);
const esc = TamgaArt.esc;
// Text that leaves the page carries the draft notice too, just as the card does.
const outText = c => (T.LANGS[c.lang].reviewed ? '' : 'DRAFT TRANSLATION. NOT FOR PATIENT USE.\n\n') + T.toText(c);
const cap = s => s[0].toUpperCase() + s.slice(1);
const framed = self !== top;               // embedded previews cannot print or receive card links
const { mark, cardHTML } = TamgaArt;

// ---- Pharmacist side
const blank = () => ({ name: '', form: 'tablet', doses: [0, 0, 0, 0], food: 'any', days: 7, warn: [], need: null });
const sample = { lang: 'es', meds: [
  { name: 'Amlodipine 5 mg', form: 'tablet', doses: [1, 0, 0, 0], food: 'any', days: 0, warn: [], need: null },
  { name: 'Metformin 500 mg', form: 'tablet', doses: [1, 0, 1, 0], food: 'with', days: 0, warn: [], need: null },
  { name: 'Amoxicillin 500 mg', form: 'capsule', doses: [1, 1, 0, 1], food: 'any', days: 7, warn: ['finish'], need: null },
  { name: 'Paracetamol 500 mg', form: 'tablet', doses: [0, 0, 0, 0], food: 'any', days: 0, warn: [], need: { dose: 1, gap: 6, times: 4 } }] };
let st = { card: sample, at: 2, sample: true }, past = [];
const KEY = 'tamga-draft-1';
const cur = () => st.card.meds[st.at];
const usable = s => { try { s?.card?.meds?.forEach(m => m.need ??= null); return s && Object.hasOwn(T.LANGS, s.card.lang) && s.card.meds.length <= T.MAX_MEDS && s.card.meds[s.at] && s.card.meds.every(m => typeof m.name === 'string' && T.DOSES[m.form] && m.doses.length === 4 && T.FOODS.includes(m.food) && m.warn.every(w => T.WARN.includes(w))); } catch { return false; } };

function change(fn, group) {
  const was = JSON.stringify(st), last = past.at(-1);
  if (!(group && last && last.group === group)) past.push({ was, group });
  if (past.length > 60) past.shift();
  fn(); st.sample = false; $('ok').checked = false; draw();
}
const FORMNAME = { tablet: 'Tablet', capsule: 'Capsule', liquid: 'Liquid (ml)', drops: 'Drops', puffs: 'Inhaler puffs' };
const FOODNAME = { any: 'Any time', before: 'Before food', with: 'With food', after: 'After food' };
const WARNNAME = { alcohol: 'No alcohol', drive: 'Do not drive', finish: 'Finish all of it', shake: 'Shake', fridge: 'Keep in fridge', whole: 'Swallow whole' };
const chips = (id, names) => $(id).innerHTML = Object.entries(names).map(([k, v]) => `<button type="button" data-v="${k}">${v}</button>`).join('');
chips('forms', FORMNAME); chips('foods', FOODNAME); chips('modes', { set: 'Set times', need: 'Only when needed' }); chips('warns', WARNNAME);
$('slots').innerHTML = T.SLOTS.map((s, i) => `<div class="slot s${i}"><b>${cap(s)}</b><output id="d${i}"></output><div><button type="button" data-i="${i}" data-d="-1" aria-label="Less, ${s}">−</button><button type="button" data-i="${i}" data-d="1" aria-label="More, ${s}">+</button></div></div>`).join('');
$('lang').innerHTML = Object.entries(T.LANGS).map(([k, l]) => `<option value="${k}">${l.name}${l.reviewed ? '' : ' (draft)'}</option>`).join('');

const opts = (id, list, text) => { const v = cur().need?.[id.slice(2)]; $(id).innerHTML = '<option value="">Choose</option>' + list.map(x => `<option value="${x}"${x === v ? ' selected' : ''}>${text(x)}</option>`).join(''); };
function draw() {
  const m = cur(), c = st.card, set = (id, on) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', on(b.dataset.v)));
  $('tabs').innerHTML = c.meds.map((x, i) => `<button type="button" data-tab="${i}" aria-pressed="${i === st.at}">${mark(i).replace('<svg', '<svg style="background:#fff;border-radius:5px;padding:2px"')}<span>${esc(x.name || 'New medicine')}</span></button>`).join('') +
    (c.meds.length < T.MAX_MEDS ? '<button type="button" data-tab="add">Add medicine</button>' : '') + (c.meds.length > 1 ? '<button type="button" data-tab="del">Remove selected</button>' : '');
  if ($('name').value !== m.name) $('name').value = m.name;
  set('forms', v => v === m.form); set('foods', v => v === m.food); set('warns', v => m.warn.includes(v));
  m.doses.forEach((d, i) => $('d' + i).textContent = d ? T.num(d) + (m.form === 'liquid' ? ' ml' : '') : '–');
  set('modes', v => (v === 'need') === !!m.need); $('slots').hidden = !!m.need; $('needs').hidden = !m.need;
  if (m.need) { opts('n-dose', T.DOSES[m.form], x => T.num(x) + (m.form === 'liquid' ? ' ml' : '')); opts('n-gap', T.GAPS, x => x + ' hours'); opts('n-times', [1, 2, 3, 4, 5, 6], x => x + (x > 1 ? ' doses' : ' dose')); }
  $('ongoing').checked = m.days === 0; $('days').disabled = m.days === 0;
  if (document.activeElement !== $('days')) $('days').value = m.days || '';
  $('lang').value = c.lang; $('undo').disabled = !past.length; $('sample').hidden = !st.sample;
  $('card').innerHTML = cardHTML(c); $('card').classList.toggle('many', c.meds.length > 3);   // printed slightly smaller so the code stays on page one
  const bad = T.validate(c);
  $('problems').innerHTML = bad.map(p => `<li>${esc(p)}</li>`).join('');
  $('read').innerHTML = c.meds.map(x => { const r = T.readback(x); return `<p><strong>${esc(x.name || 'Unnamed medicine')}</strong>: ${esc(r.take || 'no dose set')}, ${r.food}. Total per day: ${r.perDay}. Supply: ${r.supply}.</p>`; }).join('');
  $('ok').disabled = bad.length > 0;
  issue(!bad.length && $('ok').checked);
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
}
function issue(on) {
  $('out').hidden = !on; $('said').textContent = '';
  if (!on) return $('qr').replaceChildren();
  const link = location.origin + location.pathname + '#c=' + T.encode(st.card);
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, framed ? 'L' : 'M');   // written instructions are long: fewer, larger squares scan better
  $('out').classList.toggle('dense', framed);
  try { q.addData(framed ? outText(st.card) : link); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); }
  catch { $('qr').textContent = 'This card is too long for a code. Print it instead.'; }
  $('qrnote').textContent = framed ? 'In this preview the code holds the written instructions, so any phone can read them offline. On your own site it opens the picture card.' : 'The patient scans this to open the card on their phone.';
}
$('print').hidden = $('stick').hidden = framed;
$('name').oninput = e => change(() => cur().name = e.target.value, 'name' + st.at);
$('name').onblur = () => { cur().name = T.cleanName(cur().name); if ($('name').value !== cur().name) draw(); };
$('days').oninput = e => change(() => cur().days = e.target.value === '' ? NaN : Number(e.target.value), 'days' + st.at);
$('ongoing').onchange = e => change(() => cur().days = e.target.checked ? 0 : 7);
$('lang').onchange = e => change(() => st.card.lang = e.target.value);
$('forms').onclick = e => { const v = e.target.dataset.v; if (v && v !== cur().form) change(() => { cur().form = v; cur().doses = [0, 0, 0, 0]; if (cur().need) cur().need.dose = null; }); };
$('modes').onclick = e => { const v = e.target.dataset.v; if (v && (v === 'need') !== !!cur().need) change(() => { const m = cur(); m.doses = [0, 0, 0, 0]; m.need = v === 'need' ? { dose: null, gap: null, times: null } : null; if (m.need) { m.days = 0; m.warn = m.warn.filter(w => w !== 'finish'); } }); };
$('needs').onchange = e => change(() => cur().need[e.target.id.slice(2)] = e.target.value === '' ? null : Number(e.target.value));
$('foods').onclick = e => { const v = e.target.dataset.v; if (v) change(() => cur().food = v); };
$('warns').onclick = e => { const v = e.target.dataset.v; if (v) change(() => cur().warn = T.WARN.filter(w => (w === v) !== cur().warn.includes(w))); };
$('slots').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = +b.dataset.i, steps = [0, ...T.DOSES[cur().form]], n = steps[steps.indexOf(cur().doses[i]) + +b.dataset.d];
  if (n !== undefined) change(() => cur().doses[i] = n);
};
$('tabs').onclick = e => {
  const v = e.target.closest('button')?.dataset.tab; if (!v) return;
  if (v === 'add') { change(() => { st.card.meds.push(blank()); st.at = st.card.meds.length - 1; }); $('name').focus(); }
  else if (v === 'del') change(() => { st.card.meds.splice(st.at, 1); st.at = Math.max(0, st.at - 1); });
  else { st.at = +v; draw(); }
};
$('undo').onclick = () => { st = JSON.parse(past.pop().was); st.card.meds.forEach(m => m.days ??= NaN); $('ok').checked = false; draw(); };
$('clear').onclick = () => { change(() => { st.card = { lang: st.card.lang, meds: [blank()] }; st.at = 0; }); $('name').focus(); };
$('form').onsubmit = e => e.preventDefault();
$('ok').onchange = draw;
$('print').onclick = () => print();
// Box stickers: the same marks as the card, large enough to see across a kitchen.
$('stick').onclick = () => { $('stickers').innerHTML = st.card.meds.map((m, i) => `<div>${mark(i)}<b>${esc(m.name)}</b></div>`).join(''); document.body.classList.add('sticking'); print(); };
addEventListener('afterprint', () => document.body.classList.remove('sticking'));
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(outText(st.card)); $('said').textContent = 'Copied.'; } catch { $('said').textContent = 'Copying is blocked here. Use the code instead.'; } };
$('view').onclick = () => showPatient(st.card, true);

// ---- Patient side
function showPatient(card, preview) {
  const l = T.LANGS[card.lang], box = $('patient'), d = new Date(), key = 'tamga-taken-' + T.encode(card);
  const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  let taken = {};
  if (!preview) try { const s = JSON.parse(localStorage.getItem(key)); if (s?.day === day) taken = s.taken; } catch {}
  $('shop').hidden = true; box.hidden = false; box.dir = l.dir;
  const voice = () => self.speechSynthesis?.getVoices().find(v => v.lang.slice(0, 2).toLowerCase() === card.lang);
  const paint = () => {
    box.innerHTML = '<div class="actions">' + (preview ? '<button id="back" class="quiet">Back to pharmacist view</button>' : '') + (voice() ? `<button id="say">${esc(l.t.listen)}</button>` : '') + '</div>' + cardHTML(card, taken);
    if (preview) $('back').onclick = () => { self.speechSynthesis?.cancel(); box.hidden = true; $('shop').hidden = false; $('view').focus(); };
    if ($('say')) $('say').onclick = () => { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(T.toText(card).replace(/½/g, '0.5').replace(/ × /g, ', ')); u.lang = l.tag; u.voice = voice(); u.rate = .85; speechSynthesis.speak(u); };
  };
  box.onclick = e => {
    const b = e.target.closest('[data-k]'); if (!b) return;
    taken[b.dataset.k] = !taken[b.dataset.k]; b.setAttribute('aria-pressed', taken[b.dataset.k]);
    if (!preview) try { localStorage.setItem(key, JSON.stringify({ day, taken })); } catch {}
  };
  paint(); scrollTo(0, 0);
  if (self.speechSynthesis) speechSynthesis.onvoiceschanged = () => { if (!box.hidden && !$('say')) paint(); };
  // A phone left open overnight must not show yesterday's ticks.
  document.onvisibilitychange = () => { if (!document.hidden && !preview && new Date().getDate() !== d.getDate()) location.reload(); };
}
function route() {
  const v = location.hash.slice(1), tool = window.TamgaTools?.[v];
  $('desk').hidden = !tool; $('shop').hidden = !!tool;
  if (tool) { tool($('desk')); scrollTo(0, 0); } else load3D();
}
// The 3D story is for the pharmacist page only: a patient's phone never downloads it.
function load3D() { if (!$('three')) { const s = document.createElement('script'); s.id = 'three'; s.src = 'scene.js'; document.body.append(s); } }
function start(data) {
  if (location.hash.startsWith('#c=')) {
    const card = T.decode(location.hash.slice(3));
    if (card) return showPatient(card, false);
    $('shop').hidden = true; $('patient').hidden = false;
    $('patient').innerHTML = '<h1>This card is damaged</h1><p>Do not guess the dose. Ask your pharmacist for a new card.</p>';
    return;
  }
  let saved = data; if (!saved?.card) try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (usable(saved)) { saved.card.meds.forEach(m => m.days ??= NaN); st = saved; }
  draw();
  document.querySelectorAll('.dots').forEach(d => d.innerHTML = Array.from({ length: 100 }, (_, i) => i < d.dataset.n ? '<i class="on"></i>' : '<i></i>').join(''));
  route();
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#c=')) location.reload(); else if (!$('patient').hidden) return; else if (window.TamgaTools?.[location.hash.slice(1)] || !$('desk').hidden) route(); });
const hot = self.claude?.hot;
hot?.snapshot?.(() => st);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
