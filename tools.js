// Two working screens for the launch: #review (approve a translation) and #study (test whether people understand the card).
window.TamgaTools = (() => {
const T = Tamga, A = TamgaArt, esc = A.esc, get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const today = () => { const d = new Date(); return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-'); };
const back = '<p><a href="#top">Back to Tamga</a></p>';
const copy = async (text, out) => { try { await navigator.clipboard.writeText(text); out.textContent = 'Copied. Paste it into a message.'; } catch { out.innerHTML = '<textarea rows="8" readonly style="width:100%"></textarea>'; out.firstChild.value = text; out.firstChild.select(); } };

function review(box) {
  const KEY = 'tamga-review-1', all = get(KEY, {}), codes = Object.keys(T.LANGS).filter(k => k !== 'en');
  let lang = all.lang && codes.includes(all.lang) ? all.lang : codes[0];
  const draw = () => {
    const l = T.LANGS[lang], r = all[lang]?.code === l.code ? all[lang] : all[lang] = { code: l.code, who: '', marks: {} };
    all.lang = lang; put(KEY, all);
    const done = T.keys.filter(k => r.marks[k]).length, fixes = T.keys.filter(k => r.marks[k] === 'fix');
    box.innerHTML = `${back}<h1>Review a translation</h1><p>For a pharmacist who is a native speaker. Would a patient with no schooling understand each phrase, and could anyone take it the wrong way? Approve it or write a better one.</p>
      <label class="f" for="r-lang">Language<select id="r-lang">${codes.map(k => `<option value="${k}"${k === lang ? ' selected' : ''}>${T.LANGS[k].name}</option>`).join('')}</select></label>
      <label class="f" for="r-who">Your name and qualification<input id="r-who" value="${esc(r.who)}"></label>
      <div>${T.keys.map(k => `<div class="phrase"><span>${A.icon(k)}</span><div><span class="note">${esc(T.LANGS.en.t[k])}</span><b lang="${l.tag}" dir="${l.dir}">${esc(l.t[k])}</b></div><div class="row"><button type="button" class="quiet" data-k="${k}" data-v="ok" aria-pressed="${r.marks[k] === 'ok'}">Correct</button><button type="button" class="quiet" data-k="${k}" data-v="fix" aria-pressed="${r.marks[k] === 'fix'}">Change</button></div>${r.marks[k] === 'fix' ? `<input id="fix-${k}" data-fix="${k}" dir="${l.dir}" aria-label="Better wording for ${esc(T.LANGS.en.t[k])}" placeholder="Better wording" value="${esc(r['fix-' + k] || '')}">` : ''}</div>`).join('')}</div>
      <p><strong>${done} of ${T.keys.length} checked${fixes.length ? ', ' + fixes.length + ' to change' : ''}.</strong></p><div><button type="button" id="r-copy"${done === T.keys.length ? '' : ' disabled'}>Copy my review</button></div><div id="r-said" role="status"></div>`;
    box.querySelector('#r-lang').onchange = e => { lang = e.target.value; draw(); };
    box.querySelector('#r-copy').onclick = e => {
      const said = box.querySelector('#r-said'), empty = fixes.filter(k => !(r['fix-' + k] || '').trim());
      if (!r.who.trim()) return said.textContent = 'Add your name and qualification first.';
      if (empty.length) return said.textContent = 'Write a better wording for: ' + empty.map(k => T.LANGS.en.t[k]).join('; ');
      copy(['Tamga translation review', 'Language: ' + l.name + ' (' + lang + ')', 'Reviewer: ' + r.who.trim(), 'Date: ' + today(), fixes.length ? 'Result: changes needed' : 'Result: ALL PHRASES APPROVED\nApproval code: ' + l.code,
        ...fixes.map(k => k + ' | ' + T.LANGS.en.t[k] + ' | was: ' + l.t[k] + ' | now: ' + r['fix-' + k].trim())].join('\n'), said);
    };
    box.oninput = e => { if (e.target.id === 'r-who') r.who = e.target.value; else if (e.target.dataset.fix) r['fix-' + e.target.dataset.fix] = e.target.value; else return; put(KEY, all); };
    box.onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const y = scrollY, { k, v } = b.dataset; r.marks[k] = r.marks[k] === v ? undefined : v; draw(); scrollTo(0, y); (v === 'fix' && box.querySelector('#fix-' + k) || box.querySelector(`[data-k="${k}"][data-v="${v}"]`)).focus({ preventScroll: true }); };
  };
  draw();
}

// Pretend medicines, so nobody mistakes the test for advice. The two sets are equally hard: same number of facts, different answers.
const m = (name, form, doses, food, days, need = null) => ({ name, form, doses, food, days, warn: [], need });
const SETS = [
  [m('Lorvan 10 mg', 'tablet', [1, 0, 0, 0], 'any', 0), m('Peltrix 250 mg', 'capsule', [1, 0, 0, 2], 'after', 5), m('Dovaline 20 mg', 'tablet', [0, 0, 0, 0], 'any', 0, { dose: 1, gap: 8, times: 3 })],
  [m('Marbexin 5 mg', 'capsule', [0, 0, 0, 1], 'any', 0), m('Tolvarin 100 mg', 'tablet', [2, 0, 0, 1], 'before', 10), m('Quenlor 50 mg', 'tablet', [0, 0, 0, 0], 'any', 0, { dose: 2, gap: 6, times: 4 })]];
function questions(set) {
  const u = (x, d) => T.num(d) + ' × ' + x.name, at = i => set.filter(x => x.doses[i]).map(x => u(x, x.doses[i])).join(' and '), short = set.find(x => x.days), need = set.find(x => x.need);
  return [['What do you take in the morning, and how many?', at(0)], ['What do you take at bedtime, and how many?', at(3)], ['Which one has a rule about food, and what is it?', short.name + ', ' + short.food + ' food'],
    ['Which one do you stop, and after how many days?', short.name + ', ' + short.days + ' days'], ['Which one is only for when you need it, and how long do you wait before taking it again?', need.name + ', ' + need.need.gap + ' hours']];
}
// Order and prescription rotate through all four combinations, so neither format benefits from practice or an easier set.
const plan = n => { const first = n % 2 ? 'card' : 'label', set = n >> 1 & 1; return [{ kind: first, set }, { kind: first === 'card' ? 'label' : 'card', set: 1 - set }]; };

function study(box) {
  const KEY = 'tamga-study-1', s = get(KEY, { people: [], card: 'en', label: 'en' });
  let step = 0, run = null, wipe = false;
  const all = (p, k) => p[k].every(Boolean), said = () => box.querySelector('#s-said');
  const langs = v => Object.entries(T.LANGS).map(([k, l]) => `<option value="${k}"${k === v ? ' selected' : ''}>${l.name}${l.reviewed ? '' : ' (draft)'}</option>`).join('');
  const csv = () => ['person,date,card_language,label_language,reads_label,first_shown,label_prescription,' + ['label', 'card'].flatMap(k => [1, 2, 3, 4, 5].map(i => k + '_q' + i)).join(), ...s.people.map((p, i) => [i + 1, p.date, p.cardLang, p.labelLang, p.reads, p.first, 'AB'[p.labelSet], ...p.label.map(Number), ...p.card.map(Number)].join())].join('\n');
  const draw = () => {
    if (!run) {
      const n = s.people.length, right = k => s.people.filter(p => all(p, k)).length;
      box.innerHTML = `${back}<h1>Comprehension test</h1><p>Each person sees one normal label and one picture card, with pretend medicines, and answers five questions about each. It takes about five minutes.</p>
        ${n ? `<div class="score"><div><b>${right('label')} of ${n}</b>got everything right from the normal label</div><div><b>${right('card')} of ${n}</b>got everything right from the picture card</div></div>${n < 50 ? `<p class="note">${50 - n} more ${n === 49 ? 'person' : 'people'} to reach 50. Do not quote these numbers as a result yet.</p>` : ''}` : '<p><strong>No one tested yet.</strong> Results will appear here.</p>'}
        <label class="f" for="s-card">Language on the picture card<select id="s-card">${langs(s.card)}</select></label>
        <label class="f" for="s-label">Language pharmacies here print on labels<select id="s-label">${langs(s.label)}</select></label>
        <label class="f" for="s-reads">Can this person read the label language?<select id="s-reads"><option value="">Ask, then choose</option><option>yes</option><option>a little</option><option>no</option></select></label>
        <label class="check"><input type="checkbox" id="s-ok"> They are 18 or over, agreed to take part, and know the medicines are pretend</label>
        <div><button type="button" id="s-go">Start person ${n + 1}</button></div><div id="s-said" role="status"></div>
        ${n ? `<div class="row"><button type="button" class="quiet" id="s-csv">Copy results as CSV</button><button type="button" class="quiet" id="s-undo">${wipe ? 'Tap again to delete the last person' : 'Delete last person'}</button></div>` : ''}
        <p class="note">Results stay in this browser only, with no names. Copy them somewhere safe after every session.</p>`;
      box.querySelector('#s-card').onchange = e => { s.card = e.target.value; put(KEY, s); }; box.querySelector('#s-label').onchange = e => { s.label = e.target.value; put(KEY, s); };
      box.querySelector('#s-go').onclick = () => {
        const reads = box.querySelector('#s-reads').value;
        if (!reads || !box.querySelector('#s-ok').checked) return said().textContent = 'Choose their reading level and confirm they agreed.';
        run = { reads, plan: plan(n), ans: [Array(5).fill(null), Array(5).fill(null)] }; step = 0; draw(); scrollTo(0, 0);
      };
      if (n) { box.querySelector('#s-csv').onclick = () => copy(csv(), said()); box.querySelector('#s-undo').onclick = () => { if (wipe) { s.people.pop(); put(KEY, s); } wipe = !wipe; draw(); }; }
      return;
    }
    const part = run.plan[step >> 1], set = SETS[part.set], card = { lang: s.card, meds: set }, label = T.LANGS[s.label], ans = run.ans[step >> 1];
    const show = part.kind === 'card' ? A.cardHTML(card) : `<div class="plain" lang="${label.tag}" dir="${label.dir}">${esc(T.toText({ lang: s.label, meds: set }))}</div>`;
    box.innerHTML = step % 2 === 0
      ? `<p>Hand over the screen and say: “This is about three pretend medicines. Look as long as you like.”</p>${show}<div><button type="button" id="s-next">Start the questions</button></div>`
      : `<h1>Ask these out loud</h1><p>They may keep looking at it below. Mark “Right” only if every part of the answer is right. Do not help.</p>${questions(set).map(([q, a], i) => `<div class="ask-row"><strong>${esc(q)}</strong><span class="note">Right answer: ${esc(a)}</span><div class="row"><button type="button" class="quiet" data-q="${i}" data-r="1" aria-pressed="${ans[i] === true}">Right</button><button type="button" class="quiet" data-q="${i}" data-r="" aria-pressed="${ans[i] === false}">Wrong or unsure</button></div></div>`).join('')}
        <div><button type="button" id="s-next"${ans.includes(null) ? ' disabled' : ''}>${step === 1 ? 'Next: show the second one' : 'Save this person'}</button></div>${show}`;
    box.insertAdjacentHTML('beforeend', '<div><button type="button" class="quiet" id="s-stop">Stop without saving</button></div>');
    box.querySelector('#s-stop').onclick = () => { run = null; draw(); };
    box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { ans[b.dataset.q] = !!b.dataset.r; const y = scrollY; draw(); scrollTo(0, y); });
    box.querySelector('#s-next').onclick = () => {
      if (step < 3) step++; else {
        const at = k => run.plan.findIndex(p => p.kind === k);
        s.people.push({ date: today(), cardLang: s.card, labelLang: s.label, reads: run.reads, first: run.plan[0].kind, labelSet: run.plan[at('label')].set, label: run.ans[at('label')], card: run.ans[at('card')] });
        const saved = put(KEY, s); run = null; draw(); scrollTo(0, 0); said().textContent = saved ? 'Saved.' : 'This browser did not save the result. Copy the CSV now.'; return;
      }
      draw(); scrollTo(0, 0);
    };
  };
  box.oninput = box.onclick = null; draw();
}
return { review, study };
})();
