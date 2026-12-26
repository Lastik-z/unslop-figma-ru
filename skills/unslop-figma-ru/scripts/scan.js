const out = {}, all = collect(root);
const IGN = new Set(C.ignore || []), ALLOW = (C.allow || []).map((x) => x.toLowerCase()), MORE = (C.stamps || []).map((x) => x.toLowerCase()), CK = new Set(C.checks || []);
const add = (rule, o, note) => { if (IGN.has(rule)) return; const r = (out[rule] = out[rule] || { count: 0, inInstances: 0, examples: [] }); r.count++; if (o.inst) r.inInstances++; if (r.examples.length < 4) r.examples.push([o.n.id, String(note === undefined ? o.n.name : note).slice(0, 60)]); };
const STAMPS = /уникальн|инновацион|в один клик|новый уровень|откройте для себя|индивидуальн\S* подход|широк\S+ спектр|под ключ|революцион|безграничн|не просто .+, а |больше,? чем просто|раскройте потенциал|добро пожаловать обратно|начните сво[её] путешествие|бесшовн|передов\S+ технолог|команда профессионалов|что-то пошло не так|меняют подход|seamless|unleash|supercharge|elevate your/i;
const OFFICE = /осуществ|(^|\s)данн(ый|ая|ое|ые|ого|ой|ом|ых)(?=\s)|(^|\s)явля(ется|ются)|в целях|произвести оплату|посредством|в рамках/i;
const FAKE = /lorem|dolor sit|рыбн\S+ текст|^(заголовок|подзаголовок|текст|кнопка|описание|heading|title|button|label|text|лого)$|\[[^\]]+\]|123[ \u00A0,]?456/i;
const SY = "\u2190-\u21FF\u2022\u203A\u00D7\u2713-\u2717\u24D8\u2139\u25B2-\u25C4\u2B95", ONLY = new RegExp("^[" + SY + "+<>\\s]+$"), EDGE = new RegExp("^[" + SY + "]\\s|\\s[" + SY + "]$");
const sizes = new Set(), fams = new Set(), cur = new Set(), strokes = {}; let glass = 0;
for (const o of all) {
  const n = o.n;
  if (n.type === "TEXT") {
    const s = n.characters.trim(); if (!s) continue;
    if (ONLY.test(s) || /^[xх×i!?]$/i.test(s) || EDGE.test(s)) add("символ вместо иконки", o, s);
    if (/[\u{1F000}-\u{1FAFF}\u2600-\u2712\u2728\u2757\u2764\u2B50]/u.test(s)) add("эмодзи", o, s);
    const low = s.toLowerCase(); if ((STAMPS.test(s) || MORE.some((x) => low.includes(x))) && !ALLOW.some((x) => low.includes(x))) add("штамп", o, s);
    if (OFFICE.test(s)) add("канцелярит", o, s);
    if (FAKE.test(s)) add("заглушка", o, s);
    if ((s.match(/·/g) || []).length >= 2) add("цепочка через ·", o, s);
    if (/!$/.test(s) && s.length > 1 && s.length < 60) add("восклицательный знак", o, s);
    if (CK.has("мск") && /(^|\s)МСК(?![а-яё])/i.test(s)) add("МСК вместо «по Москве»", o, s);
    if (CK.has("граммы") && /\d\s?(г|гр|грамм)(?![а-яё])\.?(?!\d)/i.test(s) && !/(19|20)\d\d\s?г/.test(s)) add("вес в граммах", o, s);
    if (CK.has("коды") && /(^|\s)[A-Z]{3,}-\d+/.test(s)) add("технический код", o, s);
    if (/[а-яё] - [а-яё]/i.test(s)) add("дефис вместо тире", o, s);
    if (/\S[ \u00A0]{2,}\S/.test(n.characters)) add("двойной пробел", o, s);
    if (n.characters.match(isBreak)) add("ручной перенос строки", o, s.replace(/\n/g, " / "));
    if (fixSpaces(n.characters, maxChars(n)) !== n.characters) add("нет неразрывных пробелов", o, s);
    if (n.textAlignHorizontal === "CENTER" && lines(n) > 3) add("длинный текст по центру", o, s);
    if (typeof n.fontSize === "number") { sizes.add(n.fontSize); if (C.minSize && n.fontSize < C.minSize) add("мелкий текст", o, n.fontSize + " px: " + s); if (n.fontSize < 20 && s.length > 3 && /[А-ЯЁA-Z]{3}/i.test(s) && (n.textCase === "UPPER" || (s === s.toUpperCase() && !/\d/.test(s)))) add("капс в мелком тексте", o, s); }
    if (typeof n.fontWeight === "number" && n.fontWeight >= 800) add("начертание 800+", o, s);
    if (n.fontName !== figma.mixed) fams.add(n.fontName.family);
    for (const m of s.match(/₫|VND|₽|руб|\$|USD|€/g) || []) cur.add(m);
  }
  const f = C.keepGradients || LOGO.test(n.name) ? null : topGrad(n);
  if (f) {
    const st = f.gradientStops.map((x) => hsv(x.color)).filter((x) => x.s > 0.35);
    const g0 = n.type === "TEXT" ? "градиентный текст" : st.length > 1 && st.some((x) => x.h >= 250 && x.h <= 330) ? "фиолетовый градиент" : "градиент на фоне"; add(g0, o);
  }
  for (const e of n.effects || []) if (e.visible !== false) { if (e.type === "BACKGROUND_BLUR") glass++; if (e.type === "DROP_SHADOW" && n.type !== "TEXT" && ((e.radius >= 8 && hsv(e.color).s > 0.35 && hsv(e.color).v > 0.3 && e.color.a > 0.05) || e.radius >= 40)) add("свечение или тяжёлая тень", o); }
  if (o.inst) continue;
  if (auto(n) && n.layoutMode !== "GRID") { const b = ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "itemSpacing"].filter((k) => !(k === "itemSpacing" && n.primaryAxisAlignItems === "SPACE_BETWEEN") && !bound(n, k) && n[k] > 1.5 && n[k] % C.grid && !C.gridAllow.includes(n[k])).map((k) => Math.round(n[k] * 10) / 10); if (b.length) add("отступ мимо сетки", o, b.join(", ")); }
  if (/^(VECTOR|LINE|ELLIPSE|BOOLEAN_OPERATION)$/.test(n.type) && n.width <= 32 && n.height <= 32 && n.strokes.length && typeof n.strokeWeight === "number") { const w = Math.round(n.strokeWeight * 100) / 100; strokes[w] = (strokes[w] || 0) + 1; if (C.stroke && Math.abs(w - C.stroke) > 0.02) add("обводка иконки не " + C.stroke, o, w); }
  const k = twins(n); if (k && k.length > 1 && (Math.max(...k.map((c) => c.height)) - Math.min(...k.map((c) => c.height)) > 2)) add("соседние карточки разной высоты", o);
}
if ((cur.has("₫") && cur.has("VND")) || (cur.has("₽") && cur.has("руб")) || (cur.has("$") && cur.has("USD"))) add("разная запись валюты", { n: root }, [...cur].join(", "));
if (!C.stroke && Object.keys(strokes).length > 1) add("разная обводка иконок", { n: root }, Object.keys(strokes).join(", "));
if (glass >= 3) add("стекло повсюду", { n: root }, glass);
if (C.sizes) { const x = [...sizes].filter((s) => !C.sizes.includes(s)); if (x.length) add("размеры шрифта не из шкалы", { n: root }, x.sort((a, b) => a - b).map((v) => Math.round(v * 10) / 10).join(", ")); } else if (sizes.size > 8) add("много размеров шрифта", { n: root }, [...sizes].sort((a, b) => a - b).join(", "));
return { frame: root.name, layers: all.length, instances: all.filter((o) => o.n.type === "INSTANCE").length, fonts: [...fams], sizes: sizes.size, strokes, findings: out, texts: C.dumpTexts ? all.filter((o) => o.n.type === "TEXT").map((o) => [o.n.id, o.n.characters]) : undefined };
