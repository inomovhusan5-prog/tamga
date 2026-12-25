// Tamga core: the closed phrasebook, validation, and the card <-> link codec.
// Patients only ever see phrases from this file plus the medicine's name. Nothing is machine-translated at run time.
(function (root) {
  const SLOTS = ['morning', 'midday', 'evening', 'bedtime'];
  const MARKS = ['circle', 'triangle', 'square', 'star', 'diamond', 'zigzag'];
  const DOSES = {
    tablet: [0.5, 1, 1.5, 2, 3],
    capsule: [1, 2, 3],
    liquid: [2.5, 5, 7.5, 10, 15],
    drops: [1, 2, 3, 4, 5],
    puffs: [1, 2, 3, 4]
  };
  const FORMS = Object.keys(DOSES);
  const FOODS = ['any', 'before', 'with', 'after'];
  const WARN = ['alcohol', 'drive', 'finish', 'shake', 'fridge', 'whole'];
  const MAX_MEDS = MARKS.length, MAX_NAME = 40, MAX_DAYS = 90;
  const GAPS = [4, 6, 8, 12, 24], MAX_TIMES = 6;   // for medicines taken only when needed

  // approved: the code from the review page (#review), given once a native-speaking pharmacist has approved every phrase.
  // It is a fingerprint of the exact wording, so changing any phrase later turns the language back into a draft.
  // Draft languages print a notice on every card. English is the source text.
  const keys = ['morning', 'midday', 'evening', 'bedtime', 'tablet', 'capsule', 'liquid', 'drops', 'puffs',
    'before', 'with', 'after', 'days', 'daily', 'alcohol', 'drive', 'finish', 'shake', 'fridge', 'whole',
    'title', 'match', 'ask', 'taken', 'listen', 'need', 'gap', 'most'];
  const sum = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0; return h.toString(36); };
  const L = (name, tag, approved, list, dir) => {
    if (list.length !== keys.length) throw new Error('phrase count: ' + tag);
    const code = sum(tag + '\n' + list.join('\n'));
    return { name, tag, code, reviewed: approved === true || approved === code, dir: dir || 'ltr', t: Object.fromEntries(keys.map((k, i) => [k, list[i]])) };
  };
  const LANGS = {
    en: L('English', 'en-GB', true, ['Morning', 'Midday', 'Evening', 'Bedtime', 'Tablet', 'Capsule', 'Liquid (ml)', 'Drops', 'Puffs',
      'Before food', 'With food', 'After food', 'Number of days', 'Every day. Do not stop without asking.',
      'No alcohol', 'May make you sleepy. Do not drive.', 'Finish all of it, even if you feel better', 'Shake the bottle', 'Keep in the fridge', 'Swallow whole',
      'My medicines', 'Match the mark on the box', 'Questions? Ask your pharmacist.', 'Taken', 'Listen', 'Only when needed', 'Hours to wait before the next dose', 'Most in 24 hours']),
    es: L('Español', 'es-ES', false, ['Mañana', 'Mediodía', 'Tarde', 'Al acostarse', 'Tableta', 'Cápsula', 'Líquido (ml)', 'Gotas', 'Inhalaciones',
      'Antes de comer', 'Con comida', 'Después de comer', 'Número de días', 'Todos los días. No lo deje sin consultar.',
      'Sin alcohol', 'Puede dar sueño. No conduzca.', 'Termínelo todo, aunque se sienta mejor', 'Agite el frasco', 'Guardar en la nevera', 'Tragar entero',
      'Mis medicinas', 'Busque la misma marca en la caja', '¿Preguntas? Consulte a su farmacéutico.', 'Tomado', 'Escuchar', 'Solo si lo necesita', 'Horas de espera antes de la siguiente dosis', 'Máximo en 24 horas']),
    fr: L('Français', 'fr-FR', false, ['Matin', 'Midi', 'Soir', 'Au coucher', 'Comprimé', 'Gélule', 'Liquide (ml)', 'Gouttes', 'Bouffées',
      'Avant de manger', 'En mangeant', 'Après avoir mangé', 'Nombre de jours', 'Tous les jours. Ne pas arrêter sans demander.',
      'Pas d’alcool', 'Peut endormir. Ne conduisez pas.', 'Finissez tout, même si vous allez mieux', 'Agitez le flacon', 'Garder au réfrigérateur', 'Avaler entier',
      'Mes médicaments', 'Cherchez la même marque sur la boîte', 'Des questions ? Demandez à votre pharmacien.', 'Pris', 'Écouter', 'Seulement si besoin', 'Heures à attendre avant la prochaine dose', 'Maximum en 24 heures']),
    ru: L('Русский', 'ru-RU', false, ['Утро', 'Полдень', 'Вечер', 'Перед сном', 'Таблетка', 'Капсула', 'Жидкость (мл)', 'Капли', 'Вдохи',
      'До еды', 'Во время еды', 'После еды', 'Количество дней', 'Каждый день. Не прекращайте без консультации.',
      'Без алкоголя', 'Может вызвать сонливость. Не садитесь за руль.', 'Допейте до конца, даже если стало лучше', 'Встряхните флакон', 'Хранить в холодильнике', 'Глотать целиком',
      'Мои лекарства', 'Найдите такой же знак на коробке', 'Есть вопросы? Спросите фармацевта.', 'Принято', 'Слушать', 'Только при необходимости', 'Сколько часов ждать до следующего приёма', 'Не больше за 24 часа']),
    uz: L('Oʻzbekcha', 'uz-UZ', false, ['Ertalab', 'Tushda', 'Kechqurun', 'Uxlashdan oldin', 'Tabletka', 'Kapsula', 'Suyuq dori (ml)', 'Tomchi', 'Purkash',
      'Ovqatdan oldin', 'Ovqat bilan', 'Ovqatdan keyin', 'Kunlar soni', 'Har kuni. Soʻramasdan toʻxtatmang.',
      'Alkogol mumkin emas', 'Uyqu keltirishi mumkin. Mashina haydamang.', 'Oʻzingizni yaxshi his qilsangiz ham, oxirigacha iching', 'Idishni chayqating', 'Muzlatkichda saqlang', 'Butunligicha yuting',
      'Mening dorilarim', 'Qutidagi xuddi shu belgini toping', 'Savolingiz bormi? Farmatsevtdan soʻrang.', 'Ichildi', 'Tinglash', 'Faqat kerak boʻlganda', 'Keyingi dozagacha necha soat kutish', '24 soatda eng koʻpi']),
    ar: L('العربية', 'ar-SA', false, ['الصباح', 'الظهر', 'المساء', 'عند النوم', 'قرص', 'كبسولة', 'سائل (مل)', 'قطرات', 'بخات',
      'قبل الأكل', 'مع الأكل', 'بعد الأكل', 'عدد الأيام', 'كل يوم. لا تتوقف دون استشارة.',
      'ممنوع الكحول', 'قد يسبب النعاس. لا تقد السيارة.', 'أكمل الدواء كله حتى لو تحسنت', 'رج الزجاجة', 'يحفظ في الثلاجة', 'ابلعه كاملا',
      'أدويتي', 'ابحث عن العلامة نفسها على العلبة', 'لديك أسئلة؟ اسأل الصيدلي.', 'تم', 'استمع', 'عند الحاجة فقط', 'عدد ساعات الانتظار قبل الجرعة التالية', 'الحد الأقصى في 24 ساعة'], 'rtl'),
    hi: L('हिन्दी', 'hi-IN', false, ['सुबह', 'दोपहर', 'शाम', 'सोते समय', 'गोली', 'कैप्सूल', 'तरल दवा (ml)', 'बूँदें', 'पफ',
      'खाने से पहले', 'खाने के साथ', 'खाने के बाद', 'दिनों की संख्या', 'हर दिन। बिना पूछे बंद न करें।',
      'शराब न पिएँ', 'नींद आ सकती है। गाड़ी न चलाएँ।', 'पूरी दवा खत्म करें, चाहे आप ठीक महसूस करें', 'बोतल को हिलाएँ', 'फ्रिज में रखें', 'पूरा निगलें',
      'मेरी दवाइयाँ', 'डिब्बे पर यही निशान ढूँढें', 'कोई सवाल? अपने फार्मासिस्ट से पूछें।', 'ले ली', 'सुनें', 'सिर्फ़ ज़रूरत होने पर', 'अगली खुराक से पहले इतने घंटे रुकें', '24 घंटे में ज़्यादा से ज़्यादा'])
  };

  const cleanName = s => String(s).replace(/[~\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim();
  const total = m => m.doses.reduce((a, b) => a + b, 0);

  // Returns a list of problems. An empty list means the card may be issued.
  function validate(card) {
    const out = [];
    if (!card || !Object.hasOwn(LANGS, card.lang)) out.push('Choose a language.');
    if (!card || !Array.isArray(card.meds) || !card.meds.length) return out.concat('Add at least one medicine.');
    if (card.meds.length > MAX_MEDS) out.push('A card holds up to ' + MAX_MEDS + ' medicines.');
    const seen = new Set();
    card.meds.forEach((m, i) => {
      const n = cleanName(m.name), who = n || 'Medicine ' + (i + 1);
      if (!n) out.push(who + ': add the name and strength.');
      if (n.length > MAX_NAME) out.push(who + ': name is too long.');
      if (n && seen.has(n.toLowerCase())) out.push(who + ' is on the card twice.');
      seen.add(n.toLowerCase());
      if (!FORMS.includes(m.form)) return out.push(who + ': choose a form.');
      if (m.doses.length !== 4 || m.doses.some(d => d !== 0 && !DOSES[m.form].includes(d))) out.push(who + ': a dose is not allowed for this form.');
      else if (m.need) {
        const n = m.need;
        if (total(m)) out.push(who + ': use set times or “only when needed”, not both.');
        if (!DOSES[m.form].includes(n.dose)) out.push(who + ': choose how much to take.');
        if (!GAPS.includes(n.gap)) out.push(who + ': choose the hours to wait between doses.');
        if (!Number.isInteger(n.times) || n.times < 1 || n.times > MAX_TIMES) out.push(who + ': choose the most doses in 24 hours.');
        else if (n.times * n.gap > 24) out.push(who + ': ' + n.times + ' doses, ' + n.gap + ' hours apart, do not fit in 24 hours.');
        if (m.warn.includes('finish')) out.push(who + ': “Finish all of it” conflicts with “only when needed”.');
      }
      else if (!total(m)) out.push(who + ': set a dose for at least one time of day.');
      if (!FOODS.includes(m.food)) out.push(who + ': choose a food rule.');
      if (!Number.isInteger(m.days) || m.days < 0 || m.days > MAX_DAYS) out.push(who + ': days must be 1 to ' + MAX_DAYS + ', or ongoing.');
      if (m.warn.some(w => !WARN.includes(w))) out.push(who + ': unknown warning.');
      if (m.warn.includes('whole') && (m.need ? [m.need.dose] : m.doses).some(d => d % 1) && m.form === 'tablet') out.push(who + ': “Swallow whole” conflicts with a part-tablet dose.');
      if (m.warn.includes('finish') && m.days === 0) out.push(who + ': “Finish all of it” needs a number of days.');
    });
    return out;
  }

  function encode(card) {
    const body = ['2', card.lang, ...card.meds.map(m => [
      FORMS.indexOf(m.form), m.doses.map(d => DOSES[m.form].indexOf(d) + 1).join(''), FOODS.indexOf(m.food), m.days,
      WARN.reduce((a, w, i) => a | (m.warn.includes(w) ? 1 << i : 0), 0),
      m.need ? [DOSES[m.form].indexOf(m.need.dose) + 1, m.need.gap, m.need.times].join('-') : '0', encodeURIComponent(cleanName(m.name))
    ].join('.'))].join('~');
    return body + '~' + sum(body);
  }

  // Refuses anything damaged or out of range: a wrong card is worse than no card.
  function decode(s) {
    try {
      const at = s.lastIndexOf('~'), body = s.slice(0, at);
      if (at < 0 || sum(body) !== s.slice(at + 1)) return null;
      const [v, lang, ...rest] = body.split('~');
      if (v !== '2') return null;
      const card = { lang, meds: rest.map(r => {
        const [f, d, food, days, w, need, ...name] = r.split('.'), form = FORMS[+f], n = need.split('-').map(Number);
        return { name: decodeURIComponent(name.join('.')), form, doses: [...d].map(c => c === '0' ? 0 : DOSES[form][+c - 1]),
          food: FOODS[+food], days: +days, warn: WARN.filter((_, i) => +w & 1 << i),
          need: need === '0' ? null : { dose: DOSES[form][n[0] - 1], gap: n[1], times: n[2] } };
      }) };
      return validate(card).length ? null : card;
    } catch { return null; }
  }

  const num = d => ({ 0.5: '½', 1.5: '1½' })[d] || String(d);
  const unit = (form, n) => form === 'liquid' ? 'ml' : ({ tablet: 'tablet', capsule: 'capsule', drops: 'drop', puffs: 'puff' })[form] + (n > 1 ? 's' : '');

  // Plain-English statement of what the pictures say, for the pharmacist to check against the prescription.
  function readback(m) {
    const at = SLOTS.map((s, i) => m.doses[i] ? num(m.doses[i]) + ' ' + unit(m.form, m.doses[i]) + ' ' + (s === 'bedtime' ? 'at bedtime' : s === 'midday' ? 'at midday' : 'in the ' + s) : '').filter(Boolean);
    const food = m.food === 'any' ? 'with or without food' : m.food + ' food';
    if (m.need) {
      const { dose, gap, times } = m.need, ok = dose && gap && times, max = dose * times;
      return { take: ok ? 'only when needed, ' + num(dose) + ' ' + unit(m.form, dose) + ' at a time, waiting at least ' + gap + ' hours between doses' : '', food,
        perDay: ok ? 'at most ' + num(max) + ' ' + unit(m.form, max) + ' in 24 hours' : 'not set', supply: m.days ? 'use for up to ' + m.days + (m.days > 1 ? ' days' : ' day') : 'no end date' };
    }
    const day = total(m);
    return { take: at.join(', '), food, perDay: day + ' ' + unit(m.form, day),
      supply: m.days ? day * m.days + ' ' + unit(m.form, day * m.days) + ' for ' + m.days + (m.days > 1 ? ' days' : ' day') : 'ongoing' };
  }

  // Patient-language text: used for the listen button, copying, and the text-only QR code.
  function toText(card) {
    const t = LANGS[card.lang].t;
    const meds = card.meds.map(m => cleanName(m.name) + '\n' +
      (m.need ? [t.need + ': ' + t[m.form] + ' × ' + num(m.need.dose), t.gap + ': ' + m.need.gap, t.most + ': ' + t[m.form] + ' × ' + num(m.need.dose * m.need.times)]
        : SLOTS.map((s, i) => m.doses[i] ? t[s] + ': ' + t[m.form] + ' × ' + num(m.doses[i]) : '').filter(Boolean)).join('\n') + '\n' +
      [m.food === 'any' ? '' : t[m.food], m.days ? t.days + ': ' + m.days : m.need ? '' : t.daily, ...m.warn.map(w => t[w])].filter(Boolean).join('\n'));
    return meds.join('\n\n') + '\n\n' + t.ask;
  }

  const api = { keys, GAPS, MAX_TIMES, SLOTS, MARKS, DOSES, FORMS, FOODS, WARN, LANGS, MAX_MEDS, MAX_NAME, MAX_DAYS, cleanName, total, validate, encode, decode, num, readback, toText };
  if (typeof module !== 'undefined') module.exports = api; else root.Tamga = api;
})(this);
