// Pictograms and the card itself, shared by the pharmacist, patient, review and study screens.
window.TamgaArt = (() => {
const T = Tamga;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const svg = (inner, cls = '') => `<svg class="${cls}" viewBox="0 0 48 48" aria-hidden="true">${inner}</svg>`;
const line = 'fill="none" stroke="#17204a" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"';

// Shape carries the meaning; colour is only a second cue. Every shape can be drawn with a pen in two seconds.
const MARK = [
  '<circle cx="24" cy="24" r="19" fill="#c43f1c"/>', '<path d="M24 4l21 38H3z" fill="#17728f"/>',
  '<path d="M6 6h36v36H6z" fill="#7a3fa0"/>', '<path d="M24 2l6.5 14.5L46 18 34.500 28.500 38 44 24 36 10 44l3.500-15.500L2 18l15.500-1.500z" fill="#a86a00"/>',
  '<path d="M24 2l18 22-18 22L6 24z" fill="#b02468"/>', '<path d="M3 35l11-22 10 22 10-22 11 22" fill="none" stroke="#17204a" stroke-width="8" stroke-linejoin="round"/>'];
const mark = i => svg(MARK[i], 'mk');
const PILL = '<circle cx="24" cy="24" r="16" fill="#fff" stroke="#17204a" stroke-width="3"/><path d="M24 9v30" stroke="#17204a" stroke-width="2.500"/>';
const HALF = '<path d="M27 8a16 16 0 0 0 0 32z" fill="#fff" stroke="#17204a" stroke-width="3" stroke-linejoin="round"/><path d="M31 8a16 16 0 0 1 0 32" fill="none" stroke="#17204a" stroke-width="2" stroke-dasharray="3 4"/>';
const FORM = {
  capsule: '<g transform="rotate(-35 24 24)"><rect x="5" y="15" width="38" height="18" rx="9" fill="#fff" stroke="#17204a" stroke-width="3"/><path d="M24 15h10a9 9 0 0 1 0 18H24z" fill="#e2562f" stroke="#17204a" stroke-width="3"/></g>',
  liquid: '<path d="M10 10h28l-4 32H14z" fill="#fff"/><path d="M12.500 27h23L34 42H14z" fill="#e2562f"/><path d="M10 10h28l-4 32H14zM30 19h6M30 27h5" ' + line + '/>',
  drops: '<path d="M24 5c8 12 13 18 13 25a13 13 0 0 1-26 0c0-7 5-13 13-25z" fill="#8fd0f5" stroke="#17204a" stroke-width="3" stroke-linejoin="round"/>',
  puffs: '<path d="M8 6h14v20h16v13H8z" fill="#8fd0f5" stroke="#17204a" stroke-width="3" stroke-linejoin="round"/><path d="M12 6V2h6v4M42 28l4-3M43 33h4M42 38l4 3" ' + line + '/>'
};
const sun = (y, c) => `<circle cx="24" cy="${y}" r="9" fill="${c}" stroke="#17204a" stroke-width="2.500"/>`;
const SKY = [
  '<path d="M24 8v6M7 17l5 4M41 17l-5 4" ' + line + '/>' + '<path d="M13 36a11 11 0 0 1 22 0z" fill="#fff" stroke="#17204a" stroke-width="2.500"/><path d="M3 37h42" ' + line + '/>',
  sun(24, '#fff') + '<path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.500 3.500M34.500 34.500L38 38M38 10l-3.500 3.500M13.500 34.500L10 38" ' + line + '/>',
  '<path d="M13 28a11 11 0 0 1 22 0z" fill="#c43f1c" stroke="#17204a" stroke-width="2.500"/><path d="M3 29h42M10 36h28M17 43h14" ' + line + '/>',
  '<path d="M31 5a19 19 0 1 0 12 28A17 17 0 0 1 31 5z" fill="#ffd27a"/><path d="M39 10l1.500 4 4 1.500-4 1.500-1.500 4-1.500-4-4-1.500 4-1.500z" fill="#fff"/>'];
const PLATE = (x, r) => `<circle cx="${x}" cy="27" r="${r}" fill="#ffd27a" stroke="#17204a" stroke-width="2.500"/>`;
const MINI = x => `<ellipse cx="${x}" cy="27" rx="5" ry="5" fill="#fff" stroke="#17204a" stroke-width="2.500"/>`;
const no = '<circle cx="24" cy="24" r="21" fill="none" stroke="#c43f1c" stroke-width="4"/><path d="M9 39L39 9" stroke="#c43f1c" stroke-width="4"/>';
const ICON = {
  before: MINI(7) + '<path d="M15 27h8m-3-4l4 4-4 4" ' + line + '/>' + PLATE(36, 10),
  with: PLATE(24, 17) + MINI(24), after: PLATE(12, 10) + '<path d="M25 27h8m-3-4l4 4-4 4" ' + line + '/>' + MINI(41),
  alcohol: '<path d="M15 10h18c0 10-3 15-9 15s-9-5-9-15zM24 25v12M17 38h14" ' + line + '/>' + no,
  drive: '<path d="M10 32v-8l4-8h20l4 8v8zM10 24h28" ' + line + '/><circle cx="16" cy="33" r="3.500" fill="#17204a"/><circle cx="32" cy="33" r="3.500" fill="#17204a"/>' + no,
  finish: '<rect x="4" y="9" width="24" height="30" rx="3" ' + line + '/><path d="M11 17h2M19 17h2M11 24h2M19 24h2M11 31h2M19 31h2" stroke="#17204a" stroke-width="5" stroke-linecap="round" opacity=".3"/><path d="M31 27l5 6 9-15" fill="none" stroke="#17728f" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>',
  shake: '<path d="M18 9h12v7l4 5v20H14V21l4-5z" fill="#e2562f" stroke="#17204a" stroke-width="3" stroke-linejoin="round"/><path d="M8 18l-4 6 4 6M40 18l4 6-4 6" ' + line + '/>',
  fridge: '<rect x="11" y="4" width="26" height="40" rx="4" fill="#8fd0f5" stroke="#17204a" stroke-width="3"/><path d="M11 18h26M17 9v5M17 23v8" ' + line + '/>',
  whole: '<circle cx="24" cy="24" r="12" ' + line + '/><path d="M24 8v6l-3 5 6 5-5 6 2 5v5" ' + line + '/>' + no
};
const calendar = d => svg('<rect x="4" y="8" width="40" height="36" rx="4" fill="#fff" stroke="#17204a" stroke-width="3"/><path d="M4 18h40M14 4v8M34 4v8" ' + line + '/>' +
  (d ? `<text x="24" y="38" text-anchor="middle" font-size="19" font-weight="800" fill="#17204a">${d}</text>` : '<path d="M24 31c-4-7-12-7-12 0s8 7 12 0 12-7 12 0-8 7-12 0z" fill="none" stroke="#17204a" stroke-width="3"/>'));

const NEED = '<circle cx="24" cy="24" r="19" fill="#ffd27a" stroke="#17204a" stroke-width="3"/><path d="M14 19l7-4M34 19l-7-4M15 35c4-7 14-7 18 0" ' + line + '/><circle cx="18" cy="23" r="2" fill="#17204a"/><circle cx="30" cy="23" r="2" fill="#17204a"/>';
const inNum = (n, size) => `<text x="24" y="${24 + size * .36}" text-anchor="middle" font-size="${size}" font-weight="800" fill="#17204a">${n ?? '?'}</text>`;
const clock = h => svg('<circle cx="24" cy="26" r="19" fill="#fff" stroke="#17204a" stroke-width="3"/><path d="M19 2h10M24 2v5" ' + line + '/><g transform="translate(0 2)">' + inNum(h, 20) + '</g>');
const stop = n => svg('<path d="M15 3h18l12 12v18L33 45H15L3 33V15z" fill="#fff" stroke="#c43f1c" stroke-width="4" stroke-linejoin="round"/>' + inNum(n, String(n).length > 3 ? 14 : 19));
function pics(form, d) {
  if (form === 'tablet') return svg(PILL).repeat(Math.floor(d)) + (d % 1 ? svg(HALF) : '');
  if (form === 'capsule') return svg(FORM.capsule).repeat(d);
  return svg(FORM[form]);
}
function cardHTML(card, taken) {
  const l = T.LANGS[card.lang], t = l.t;
  const amount = (m, d) => '<strong dir="ltr">' + T.num(d) + (m.form === 'liquid' ? ' ml' : '') + '</strong>';
  const bands = T.SLOTS.map((s, i) => `<div class="time s${i}"><div class="when">${svg(SKY[i])}${esc(t[s])}</div><div class="doses">${
    card.meds.map((m, k) => {
      if (!m.doses[i]) return '';
      const label = esc(`${t[s]}: ${m.name}, ${t[m.form]} × ${T.num(m.doses[i])}`), inner = mark(k) + pics(m.form, m.doses[i]) + amount(m, m.doses[i]);
      return taken ? `<button class="dose" data-k="${k}-${i}" aria-pressed="${!!taken[k + '-' + i]}" aria-label="${label}">${inner}</button>` : `<div class="dose" role="img" aria-label="${label}">${inner}</div>`;
    }).join('') || '<span class="none">–</span>'}</div></div>`).join('') + (card.meds.some(m => m.need) ? `<div class="time s4"><div class="when">${svg(NEED)}${esc(t.need)}</div><div class="doses">${
    card.meds.map((m, k) => m.need ? `<div class="dose" role="img" aria-label="${esc(`${t.need}: ${m.name}, ${t[m.form]} × ${m.need.dose ? T.num(m.need.dose) : '?'}`)}">${mark(k)}${m.need.dose ? pics(m.form, m.need.dose) + amount(m, m.need.dose) : '?'}</div>` : '').join('')}</div></div>` : '');
  const li = (i, s) => `<li>${i}<span>${esc(s)}</span></li>`;
  const about = card.meds.map((m, k) => `<div>${mark(k)}<div><b dir="auto">${esc(m.name || '…')}</b><ul>${
    (m.food === 'any' ? '' : li(svg(ICON[m.food], 'food'), t[m.food])) + (m.need ? li(clock(m.need.gap), t.gap + ': ' + (m.need.gap ?? '?')) + li(stop(m.need.dose && m.need.times ? T.num(m.need.dose * m.need.times) : null), t.most + ': ' + t[m.form] + '\u00a0×\u00a0' + (m.need.dose && m.need.times ? T.num(m.need.dose * m.need.times) : '?')) : '') + (m.days || (!m.need && m.days === 0) ? li(calendar(m.days), m.days ? t.days + ': ' + m.days : t.daily) : '') + m.warn.map(w => li(svg(ICON[w]), t[w])).join('')}</ul></div></div>`).join('');
  return `<article class="card" lang="${l.tag}" dir="${l.dir}">${l.reviewed ? '' : [...new Set([card.lang, TamgaUI.lang])].map(k => `<div class="draft" lang="${T.LANGS[k].tag}" dir="${T.LANGS[k].dir}">${esc(TamgaUI.t('draft', 0, k))}</div>`).join('')}<header><b>${esc(t.title)}</b><span>${esc(t.match)}</span></header>${bands}<div class="about">${about}<p class="ask">${esc(t.ask)}</p></div></article>`;
}
const icon = k => T.SLOTS.includes(k) ? svg(SKY[T.SLOTS.indexOf(k)]) : T.FORMS.includes(k) ? pics(k, 1) : k === 'days' ? calendar(7) : k === 'daily' ? calendar(0) : k === 'need' ? svg(NEED) : k === 'gap' ? clock(6) : k === 'most' ? stop(4) : k === 'match' ? mark(0) : ICON[k] ? svg(ICON[k]) : '';
const either = svg(PLATE(24, 17) + '<path d="M16 27l6 6 11-13" ' + line + '/>');
const speaker = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M6 18h9l11-9v30l-11-9H6z" fill="currentColor"/><path d="M33 17c4 4 4 10 0 14M38 11c8 8 8 18 0 26" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>';
return { pics, either, speaker, esc, mark: i => mark(i), sky: i => svg(SKY[i]), icon, cardHTML };
})();
