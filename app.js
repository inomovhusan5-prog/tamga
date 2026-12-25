{
const T = Tamga, $ = id => document.getElementById(id);
const esc = TamgaArt.esc;
// Text that leaves the page carries the draft notice too, just as the card does.
const outText = c => (T.LANGS[c.lang].reviewed ? '' : 'DRAFT TRANSLATION. NOT FOR PATIENT USE.\n\n') + T.toText(c);
const cap = s => s && s[0].toUpperCase() + s.slice(1);
const framed = self !== top;               // embedded previews cannot print or receive card links
const { mark, cardHTML } = TamgaArt;

// ---- Pharmacist side: one question at a time.
const STEPS = ['lang', 'name', 'when', 'more', 'check', 'done'];
const LABEL = { lang: 'Language', name: 'Medicine', when: 'When', more: 'Details', check: 'Check', done: 'Hand over' };
const ASKED = { lang: 'Which language does the patient read or speak?', name: 'What is the medicine?', when: 'How much, and when?', more: 'A few details', check: 'Does this match the prescription?', done: 'Ready to hand over' };
// Whole tablets and capsules start at 1. Nothing else is guessed: days, millilitres, drops and puffs must be chosen.
const usual = form => form === 'tablet' || form === 'capsule' ? 1 : null;
const blank = () => ({ name: '', form: 'tablet', amt: 1, doses: [0, 0, 0, 0], food: 'any', days: NaN, warn: [], need: null });
const fresh = lang => ({ card: { lang: lang || 'en', meds: [blank()] }, at: 0, step: 'lang' });
const sample = () => ({ at: 0, step: 'check', sample: true, card: { lang: 'es', meds: [
  { name: 'Amlodipine 5 mg', form: 'tablet', amt: 1, doses: [1, 0, 0, 0], food: 'any', days: 0, warn: [], need: null },
  { name: 'Metformin 500 mg', form: 'tablet', amt: 1, doses: [1, 0, 1, 0], food: 'with', days: 0, warn: [], need: null },
  { name: 'Amoxicillin 500 mg', form: 'capsule', amt: 1, doses: [1, 1, 0, 1], food: 'any', days: 7, warn: ['finish'], need: null },
  { name: 'Paracetamol 500 mg', form: 'tablet', amt: 1, doses: [0, 0, 0, 0], food: 'any', days: 0, warn: [], need: { dose: 1, gap: 6, times: 4 } }] } });
// Suggestions fill in the name and what it looks like, never a dose.
const COMMON = { tablet: ['Amlodipine 5 mg', 'Amlodipine 10 mg', 'Aspirin 75 mg', 'Atorvastatin 20 mg', 'Atorvastatin 40 mg', 'Azithromycin 500 mg', 'Bisoprolol 5 mg', 'Cetirizine 10 mg', 'Ciprofloxacin 500 mg', 'Enalapril 10 mg', 'Furosemide 40 mg', 'Hydrochlorothiazide 25 mg', 'Ibuprofen 200 mg', 'Ibuprofen 400 mg', 'Levothyroxine 50 mcg', 'Lisinopril 10 mg', 'Loratadine 10 mg', 'Losartan 50 mg', 'Metformin 500 mg', 'Metformin 850 mg', 'Metronidazole 400 mg', 'Paracetamol 500 mg', 'Simvastatin 20 mg'],
  capsule: ['Amoxicillin 250 mg', 'Amoxicillin 500 mg', 'Doxycycline 100 mg', 'Omeprazole 20 mg'], liquid: ['Amoxicillin 250 mg/5 ml', 'Ibuprofen 100 mg/5 ml', 'Paracetamol 120 mg/5 ml'], puffs: ['Salbutamol 100 mcg'] };
const HINTS = Object.entries(COMMON).flatMap(([form, names]) => names.map(name => ({ name, form }))).sort((a, b) => a.name.localeCompare(b.name));

let st = fresh(), past = [], approved = '';          // approved: the exact card a person confirmed
const KEY = 'tamga-draft-2';
const cur = () => st.card.meds[st.at];
const usable = s => { try { return s && STEPS.includes(s.step) && Object.hasOwn(T.LANGS, s.card.lang) && s.card.meds.length <= T.MAX_MEDS && s.card.meds[s.at] && s.card.meds.every(m => typeof m.name === 'string' && T.DOSES[m.form] && m.doses.length === 4 && T.FOODS.includes(m.food) && m.warn.every(w => T.WARN.includes(w))); } catch { return false; } };
const same = () => approved !== '' && approved === T.encode(st.card);

function change(fn, group) {
  const was = JSON.stringify(st), last = past.at(-1);
  if (!(group && last && last.group === group)) past.push({ was, group });
  if (past.length > 60) past.shift();
  fn(); approved = ''; $('problem').textContent = ''; draw();
}
// What is still missing on one step, in words. Uses the same rules that lock the finished card.
function missing(step, m = cur(), k = st.at) {
  const probe = o => T.validate({ lang: st.card.lang, meds: [{ name: 'x', form: m.form, doses: [T.DOSES[m.form][0], 0, 0, 0], food: 'any', days: 1, warn: [], need: null, ...o }] })[0]?.replace(/^x: /, '') || '';
  if (step === 'name') { const n = T.cleanName(m.name); return !n ? 'Type the name and strength first.' : st.card.meds.some((o, i) => i !== k && T.cleanName(o.name).toLowerCase() === n.toLowerCase()) ? n + ' is already on this card.' : ''; }
  if (step === 'when') return !m.amt ? 'Choose how much to take each time.' : !m.need && !T.total(m) ? 'Choose how often.' : cap(probe({ doses: m.doses, need: m.need }));
  if (step === 'more') return Number.isInteger(m.days) ? cap(probe({ doses: m.doses, need: m.need, food: m.food, days: m.days, warn: m.warn })) : 'Choose for how long.';
  return '';
}
const firstGap = (m, k) => ['name', 'when', 'more'].find(s => missing(s, m, k));
const FORMNAME = { tablet: 'Tablet', capsule: 'Capsule', liquid: 'Liquid', drops: 'Drops', puffs: 'Inhaler' };
const FOODNAME = { any: 'Doesn’t matter', before: 'Before food', with: 'With food', after: 'After food' };
const WARNNAME = { alcohol: 'No alcohol', drive: 'Do not drive', finish: 'Finish all of it', shake: 'Shake', fridge: 'Keep in fridge', whole: 'Swallow whole' };
const say = (form, d) => T.num(d) + (form === 'liquid' ? ' ml' : '');
const group = (id, names, pic) => $(id).innerHTML = Object.entries(names).map(([k, v]) => `<button type="button" data-v="${k}">${pic ? `<i>${pic(k)}</i>` : ''}<span>${v}</span></button>`).join('');
const { icon } = TamgaArt;
$('langs').innerHTML = Object.entries(T.LANGS).map(([k, l]) => `<button type="button" data-v="${k}"><span lang="${l.tag}">${l.name}</span>${l.reviewed ? '' : '<small>draft</small>'}</button>`).join('');
group('forms', FORMNAME, icon); group('foods', FOODNAME, k => k === 'any' ? TamgaArt.either : icon(k)); group('warns', WARNNAME, icon);
group('often', { 1: 'Once a day', 2: 'Twice a day', 3: '3 times a day', 4: '4 times a day', need: 'Only when needed' });
$('gap').innerHTML = T.GAPS.map(g => `<button type="button" data-v="${g}">${g} hours</button>`).join('');
$('times').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<button type="button" data-v="${n}">${n}</button>`).join('');
group('long', { 3: '3 days', 5: '5 days', 7: '7 days', 10: '10 days', 14: '14 days', 0: 'Every day, no end date' });
$('slots').innerHTML = T.SLOTS.map((s, i) => `<div class="slot s${i}"><button type="button" class="turn" data-i="${i}">${TamgaArt.sky(i)}<b>${cap(s)}</b><output id="d${i}"></output></button><div><button type="button" data-i="${i}" data-d="-1" aria-label="Less, ${s}">−</button><button type="button" data-i="${i}" data-d="1" aria-label="More, ${s}">+</button></div></div>`).join('');
$('path').innerHTML = STEPS.map((s, i) => `<li><button type="button" data-go="${s}"><i>${i + 1}</i><span>${LABEL[s]}</span></button></li>`).join('');

const open = s => { const i = STEPS.indexOf(s), now = STEPS.indexOf(st.step); return s === 'done' ? same() : s === 'check' ? !firstGap() : i <= now || STEPS.slice(1, i).every(x => !missing(x)); };
let amountsFor = '';
function draw() {
  const m = cur(), c = st.card, set = (id, on) => $(id).querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', !!on(b.dataset.v)));
  if (st.step === 'done' && !same()) st.step = 'check';
  const step = st.step, at = STEPS.indexOf(step), bad = T.validate(c), untouched = c.meds.length === 1 && !m.name && !T.total(m);
  document.querySelectorAll('[data-step]').forEach(e => e.hidden = e.dataset.step !== step);
  $('make').dataset.at = step;
  $('q').textContent = ASKED[step];
  $('path').querySelectorAll('button').forEach((b, i) => { b.disabled = !open(b.dataset.go); b.classList.toggle('past', i < at); i === at ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); });
  $('example').hidden = !untouched; $('clear').hidden = untouched; $('undo').hidden = !past.length;
  set('langs', v => v === c.lang);
  // Medicine
  if ($('name').value !== m.name) $('name').value = m.name;
  const typed = T.cleanName(m.name).toLowerCase(), hints = typed && step === 'name' ? HINTS.filter(h => h.name.toLowerCase().startsWith(typed) && h.name.toLowerCase() !== typed).slice(0, 4) : [];
  $('hints').innerHTML = hints.map(h => `<button type="button" data-n="${esc(h.name)}" data-f="${h.form}"><i>${icon(h.form)}</i>${esc(h.name)}</button>`).join('');
  set('forms', v => v === m.form); $('mine').innerHTML = mark(st.at);
  // When
  if (amountsFor !== m.form) { amountsFor = m.form; $('amount').innerHTML = T.DOSES[m.form].map(d => `<button type="button" data-v="${d}"><i>${TamgaArt.pics(m.form, d)}</i><span>${say(m.form, d)}</span></button>`).join(''); }
  const count = m.doses.filter(Boolean).length;
  set('amount', v => +v === m.amt); set('often', v => v === 'need' ? m.need : !m.need && +v === count);
  $('rest').hidden = !m.amt; $('set').hidden = !!m.need || !count; $('needs').hidden = !m.need;
  m.doses.forEach((d, i) => { const box = $('d' + i).closest('.slot'); $('d' + i).textContent = d ? say(m.form, d) : 'Off'; box.classList.toggle('off', !d); box.querySelector('.turn').setAttribute('aria-pressed', !!d); });
  set('gap', v => +v === m.need?.gap); set('times', v => +v === m.need?.times);
  $('times').querySelectorAll('button').forEach(b => b.disabled = !!m.need?.gap && b.dataset.v * m.need.gap > 24);
  // Details
  set('long', v => +v === m.days); set('foods', v => v === m.food); set('warns', v => m.warn.includes(v));
  $('warns').querySelector('[data-v=finish]').hidden = m.days === 0 || !!m.need;
  if (document.activeElement !== $('days')) $('days').value = m.days > 0 && !$('long').querySelector(`[data-v="${m.days}"]`) ? m.days : '';
  // Check
  $('read').innerHTML = c.meds.map((x, i) => {
    const gap = firstGap(x, i), r = T.readback(x), name = esc(T.cleanName(x.name) || 'New medicine');
    return `<div class="med">${mark(i)}<div><b>${name}</b><p>${gap ? `<em>${esc(missing(gap, x, i))}</em>` : `${cap(esc(r.take))}, ${r.food}.<br>Total per day: ${r.perDay}. Supply: ${r.supply}.`}</p></div><div class="row"><button type="button" class="quiet" data-edit="${i}" aria-label="Edit ${name}">Edit</button>${c.meds.length > 1 ? `<button type="button" class="quiet" data-drop="${i}" aria-label="Remove ${name}">Remove</button>` : ''}</div></div>`;
  }).join('');
  $('add').hidden = c.meds.length >= T.MAX_MEDS;
  $('foot').hidden = step === 'done'; $('back').hidden = step === 'lang';
  $('next').textContent = step === 'check' ? 'Yes, it matches' : step === 'more' ? 'Check the card' : 'Next';
  $('next').disabled = step === 'check' && bad.length > 0;
  $('cardnote').textContent = st.sample ? 'Example prescription, not medical advice.' : step === 'check' || step === 'done' ? 'The patient’s card' : 'The card fills in as you answer.';
  $('card').innerHTML = cardHTML(c); $('card').classList.toggle('many', c.meds.length > 3);   // printed slightly smaller so the code stays on page one
  issue(step === 'done');
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch {}
}
function go(step, quiet) {
  st.step = step; $('problem').textContent = ''; draw();
  if (quiet) return;
  if ($('make').getBoundingClientRect().top < 0 || innerWidth < 861) $('make').scrollIntoView();
  (step === 'name' && matchMedia('(pointer:fine)').matches ? $('name') : $('q')).focus({ preventScroll: true });
}
function next() {
  const s = st.step, no = missing(s);
  if (no) { $('problem').textContent = no; return; }
  if (s === 'name') cur().name = T.cleanName(cur().name);
  if (s === 'check') { if (T.validate(st.card).length) return; approved = T.encode(st.card); }
  go(STEPS[STEPS.indexOf(s) + 1]);
}
function back() {
  const m = cur(), many = st.card.meds.length > 1;
  if (st.step === 'name' && many) { if (!m.name && !T.total(m) && !m.need) { st.card.meds.splice(st.at, 1); st.at = st.card.meds.length - 1; } return go('check'); }
  go(STEPS[STEPS.indexOf(st.step) - 1]);
}
function issue(on) {
  $('said').textContent = '';
  if (!on) return $('qr').replaceChildren();
  $('todraw').innerHTML = st.card.meds.map((m, i) => `<li>${mark(i)}<span>${esc(m.name)}</span></li>`).join('');
  const link = location.origin + location.pathname + '#c=' + T.encode(st.card);
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const q = qrcode(0, framed ? 'L' : 'M');   // written instructions are long: fewer, larger squares scan better
  $('out').classList.toggle('dense', framed);
  try { q.addData(framed ? outText(st.card) : link); q.make(); $('qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true }); }
  catch { $('qr').textContent = 'This card is too long for a code. Print it instead.'; }
  $('qrnote').textContent = framed ? 'In this preview the code holds the written instructions, so any phone can read them offline. On your own site it opens the picture card.' : 'Let the patient scan this with their phone, or print the card.';
}
$('print').hidden = $('stick').hidden = framed;
const pick = (id, fn) => $(id).onclick = e => { const b = e.target.closest('button'); if (b) fn(b.dataset.v, b); };
$('form').onsubmit = e => { e.preventDefault(); next(); };
$('back').onclick = back;
$('path').onclick = e => { const s = e.target.closest('button')?.dataset.go; if (s && s !== st.step) go(s); };
pick('langs', v => { if (v !== st.card.lang) change(() => st.card.lang = v); go(st.card.meds.length > 1 || !firstGap() ? 'check' : 'name'); });
$('name').oninput = e => change(() => { cur().name = e.target.value; st.sample = false; }, 'name' + st.at);
const shape = form => { const m = cur(); if (m.form === form) return; m.form = form; m.amt = usual(form); m.doses = [0, 0, 0, 0]; m.need = null; };
pick('hints', (_, b) => { change(() => { cur().name = b.dataset.n; shape(b.dataset.f); }); $('next').focus({ preventScroll: true }); });
pick('forms', v => { if (v !== cur().form) change(() => shape(v)); });
pick('amount', v => change(() => { const m = cur(); m.amt = +v; m.doses = m.doses.map(d => d ? m.amt : 0); if (m.need) m.need.dose = m.amt; }));
pick('often', v => { const m = cur();
  if (v === 'need') { if (!m.need) change(() => { m.doses = [0, 0, 0, 0]; m.need = { dose: m.amt, gap: null, times: null }; m.warn = m.warn.filter(w => w !== 'finish'); }); return; }
  if (m.need || m.doses.filter(Boolean).length !== +v) change(() => { m.need = null; m.doses = [[1, 0, 0, 0], [1, 0, 1, 0], [1, 1, 1, 0], [1, 1, 1, 1]][v - 1].map(x => x * m.amt); }); });
$('slots').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const m = cur(), i = +b.dataset.i, steps = [0, ...T.DOSES[m.form]], n = b.dataset.d ? steps[steps.indexOf(m.doses[i]) + +b.dataset.d] : m.doses[i] ? 0 : m.amt;
  if (n !== undefined) change(() => m.doses[i] = n);
};
pick('gap', v => change(() => { const n = cur().need; n.gap = +v; if (n.times * n.gap > 24) n.times = null; }));
pick('times', v => change(() => cur().need.times = +v));
const last = d => { const m = cur(); m.days = d; if (d === 0) m.warn = m.warn.filter(w => w !== 'finish'); };
pick('long', v => { $('days').value = ''; change(() => last(+v)); });
$('days').oninput = e => change(() => last(e.target.value === '' ? NaN : +e.target.value || NaN), 'days' + st.at);
pick('foods', v => change(() => cur().food = v));
pick('warns', v => change(() => cur().warn = T.WARN.filter(w => (w === v) !== cur().warn.includes(w))));
$('read').onclick = e => { const { edit, drop } = e.target.dataset;
  if (edit) { st.at = +edit; go(firstGap() || 'name'); }
  if (drop) change(() => { st.card.meds.splice(+drop, 1); st.at = Math.max(0, st.card.meds.length - 1); }); };
$('add').onclick = () => { change(() => { st.card.meds.push(blank()); st.at = st.card.meds.length - 1; st.sample = false; }); go('name'); };
const revive = s => { s.card.meds.forEach(m => { m.days ??= NaN; m.need ??= null; m.amt ??= m.need?.dose || m.doses.find(Boolean) || usual(m.form); }); return s; };
$('undo').onclick = () => { st = revive(JSON.parse(past.pop().was)); approved = ''; go(st.step, true); };
$('clear').onclick = $('again').onclick = () => { change(() => { st = fresh(); }); go('lang'); };
$('example').onclick = () => { change(() => { st = sample(); }); go('check'); };
$('change').onclick = () => go('check');
$('demo').onclick = () => showPatient(sample().card, true);
$('print').onclick = () => print();
// Box stickers: the same marks as the card, large enough to see across a kitchen.
$('stick').onclick = () => { $('stickers').innerHTML = st.card.meds.map((m, i) => `<div>${mark(i)}<b>${esc(m.name)}</b></div>`).join(''); document.body.classList.add('sticking'); print(); };
addEventListener('afterprint', () => document.body.classList.remove('sticking'));
$('copy').onclick = async () => { try { await navigator.clipboard.writeText(outText(st.card)); $('said').textContent = 'Copied.'; } catch { $('said').textContent = 'Copying is blocked here. Use the code instead.'; } };
$('view').onclick = () => showPatient(st.card, true);

// ---- Patient side
function showPatient(card, preview) {
  const from = scrollY, asked = document.activeElement, l = T.LANGS[card.lang], box = $('patient'), d = new Date(), key = 'tamga-taken-' + T.encode(card);
  const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  let taken = {};
  if (!preview) try { const s = JSON.parse(localStorage.getItem(key)); if (s?.day === day) taken = s.taken; } catch {}
  $('shop').hidden = true; box.hidden = false; box.dir = l.dir;
  const voice = () => self.speechSynthesis?.getVoices().find(v => v.lang.slice(0, 2).toLowerCase() === card.lang);
  const paint = () => {
    box.innerHTML = '<div class="actions">' + (preview ? '<button id="leave" class="quiet">Back</button>' : '') + (voice() ? `<button id="say">${TamgaArt.speaker}${esc(l.t.listen)}</button>` : '') + '</div>' + cardHTML(card, taken);
    if (preview) $('leave').onclick = () => { self.speechSynthesis?.cancel(); box.hidden = true; $('shop').hidden = false; scrollTo({ top: from, behavior: 'instant' }); asked?.focus({ preventScroll: true }); };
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
  if (usable(saved)) st = revive(saved);
  draw();
  document.querySelectorAll('.dots').forEach(d => d.innerHTML = Array.from({ length: 100 }, (_, i) => i < d.dataset.n ? '<i class="on"></i>' : '<i></i>').join(''));
  route();
}
addEventListener('hashchange', () => { if (location.hash.startsWith('#c=')) location.reload(); else if (!$('patient').hidden) return; else if (window.TamgaTools?.[location.hash.slice(1)] || !$('desk').hidden) route(); });
const hot = self.claude?.hot;
hot?.snapshot?.(() => st);
hot?.ready ? hot.ready(start) : start(hot?.data);
}
