const { test } = require('node:test'), assert = require('node:assert'), T = require('./core.js');
const med = o => ({ name: 'Amoxicillin 500 mg', form: 'capsule', doses: [1, 1, 0, 1], food: 'any', days: 7, warn: ['finish'], need: null, ...o });
const card = (...m) => ({ lang: 'uz', meds: m.length ? m : [med()] });

test('every form, dose, food rule, warning and language survives the link', () => {
  let n = 0;
  for (const lang in T.LANGS) for (const form of T.FORMS) for (const d of T.DOSES[form]) for (const food of T.FOODS)
    for (let slot = 0; slot < 4; slot++) {
      const doses = [0, 0, 0, 0]; doses[slot] = d;
      const c = { lang, meds: [med({ form, doses, food, warn: ['alcohol', 'fridge'], name: 'Дори 2.5 mg/5 ml' })] };
      assert.deepStrictEqual(T.decode(T.encode(c)), c); n++;
    }
  assert.ok(n > 2000);
});
test('any single changed character is refused', () => {
  const s = T.encode(card(med(), med({ name: 'Metformin 500 mg', form: 'tablet', warn: [] })));
  for (let i = 0; i < s.length; i++) for (const r of '0123456789.~a') if (r !== s[i])
    assert.strictEqual(T.decode(s.slice(0, i) + r + s.slice(i + 1)), null, i + r);
});
test('truncated or junk links are refused', () => {
  const s = T.encode(card());
  for (let i = 0; i < s.length; i++) assert.strictEqual(T.decode(s.slice(0, i)), null);
  for (const j of ['', '~', 'x~y', '1~en~811c9dc5']) assert.strictEqual(T.decode(j), null);
});
test('unsafe or incomplete cards are blocked', () => {
  const bad = o => assert.ok(T.validate(card(med(o))).length, JSON.stringify(o));
  bad({ name: ' ' }); bad({ doses: [0, 0, 0, 0] }); bad({ doses: [0.5, 0, 0, 0] }); bad({ doses: [9, 0, 0, 0] });
  bad({ days: -1 }); bad({ days: 1.5 }); bad({ days: 91 }); bad({ days: NaN }); bad({ days: 0 });
  bad({ form: 'tablet', doses: [0.5, 0, 0, 0], warn: ['whole'] });
  assert.ok(T.validate(card(med(), med())).length, 'duplicate medicine');
  assert.deepStrictEqual(T.validate(card()), []);
});
const prn = (need, o) => med({ form: 'tablet', doses: [0, 0, 0, 0], days: 0, warn: [], need: { dose: 1, gap: 6, times: 4, ...need }, ...o });
test('every valid "only when needed" rule survives the link, and no impossible one is allowed', () => {
  let ok = 0;
  for (const form of T.FORMS) for (const dose of T.DOSES[form]) for (const gap of T.GAPS) for (let times = 1; times <= T.MAX_TIMES; times++) {
    const c = card(prn({ dose, gap, times }, { form })), fits = gap * times <= 24;
    assert.equal(T.validate(c).length === 0, fits);
    if (fits) { assert.deepStrictEqual(T.decode(T.encode(c)), c); ok++; } else assert.equal(T.decode(T.encode(c)), null);
  }
  assert.ok(ok > 200);
  for (const c of [prn({ gap: null }), prn({ times: null }), prn({ dose: null }), prn({ gap: 5 }), prn({}, { doses: [1, 0, 0, 0] }), prn({}, { warn: ['finish'], days: 3 })]) assert.ok(T.validate(card(c)).length);
});
test('"only when needed" never tells the patient to take it every day', () => {
  for (const l in T.LANGS) { const x = T.toText({ lang: l, meds: [prn()] }), t = T.LANGS[l].t; assert.ok(!x.includes(t.daily)); assert.ok(x.includes(t.most + ': ' + t.tablet + ' × 4')); assert.ok(x.includes(t.gap + ': 6')); }
  assert.ok(T.toText({ lang: 'en', meds: [prn({ dose: 2 })] }).includes(T.LANGS.en.t.most + ': ' + T.LANGS.en.t.tablet + ' × 8'));
});
test('the daily total adds up', () => { assert.equal(T.total(med()), 3); });
test('patient text contains no English phrases in other languages', () => {
  const en = Object.values(T.LANGS.en.t);
  for (const l in T.LANGS) if (l !== 'en') { const x = T.toText({ lang: l, meds: [med({ warn: T.WARN, food: 'after' })] }); for (const p of en) assert.ok(!x.includes(p), l + p); }
});
test('1½ keeps its order in right-to-left text', () => {
  const x = T.toText({ lang: 'ar', meds: [med({ form: 'tablet', doses: [1.5, 0, 0, 0] })] });
  assert.ok(x.includes('\u200e1½\u200e'));
});
