const C = __CONFIG__, NB = "\u00A0";
let root = await figma.getNodeByIdAsync("__ROOT__");
if (!root || !("children" in root)) return { error: "Фрейм не найден или пуст" };
const rgb = (h) => ({ r: parseInt(h.slice(1, 3), 16) / 255, g: parseInt(h.slice(3, 5), 16) / 255, b: parseInt(h.slice(5, 7), 16) / 255 });
const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
const hsv = (c) => { const x = Math.max(c.r, c.g, c.b), m = Math.min(c.r, c.g, c.b), d = x - m; const h = !d ? 0 : x === c.r ? ((c.g - c.b) / d) % 6 : x === c.g ? (c.b - c.r) / d + 2 : (c.r - c.g) / d + 4; return { h: (h * 60 + 360) % 360, s: x ? d / x : 0, v: x }; };
const lum = (c) => { const f = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4); return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
const skipIds = new Set(C.keep || []), LOGO = /лого|logo/i;
const collect = (r) => { const a = []; (function w(n, inst) { if (n.visible === false || skipIds.has(n.id)) return; inst = inst || (n.type === "INSTANCE" ? n : null); a.push({ n, inst }); if ("children" in n) n.children.forEach((c) => w(c, inst)); })(r, null); return a; };
const bound = (n, k) => { const b = n.boundVariables && n.boundVariables[k]; return Array.isArray(b) ? b.length > 0 : !!b; };
const auto = (n) => !!n && !!n.layoutMode && n.layoutMode !== "NONE";
const vis = (n) => (Array.isArray(n.fills) ? n.fills.filter((f) => f.visible !== false) : []);
// Верхняя видимая непрозрачная заливка: если это градиент, возвращает его.
const topGrad = (n) => { for (const f of [...vis(n)].reverse()) { const o = f.opacity === undefined ? 1 : f.opacity; if (f.type.startsWith("GRADIENT") && o > 0.9 && f.gradientStops.every((s) => s.color.a >= 0.85)) return f; if (o > 0.9 && (f.type === "SOLID" || f.type === "IMAGE")) return null; } return null; };
const lines = (t) => { if (typeof t.fontSize !== "number") return t.height > 40 ? 2 : 1; const l = t.lineHeight, f = t.fontSize; const p = l && l.unit === "PIXELS" ? l.value : l && l.unit === "PERCENT" ? (f * l.value) / 100 : f * 1.25; return Math.max(1, Math.round(t.height / p)); };
const fixSpaces = (s, max) => {
  let r = s.replace(/(\d) (?=(кг|г|м|см|мм|км|мин|ч|шт|руб|VND|USD|₽|₫|\$|€|%)(?![а-яёa-z]))/gi, "$1" + NB);
  if (!/\+\d/.test(r)) r = r.replace(/(^|[^\d.,:])(\d{1,3}(?: \d{3})+)(?!\d)/g, (m, a, b) => a + b.replace(/ /g, NB));
  const sh = /(^|[\s«(])(а|и|в|к|с|у|о|я|во|до|за|из|ко|на|не|ни|но|об|от|по|со|то|для|без|при|над|под|или|как|что) (?=\S)/gi;
  r = r.replace(sh, "$1$2" + NB).replace(sh, "$1$2" + NB).replace(/ ([—–]) /g, NB + "$1 ");
  if (!max) return r;
  r = r.split(/([\n\u2028])/).map((p) => { const m = p.match(/^(.*\S) (\S+(?:\u00A0\S+)*)$/); if (!m) return p; const v = m[1].split(" ").pop(), q = m[2].split(NB); return (q.length === 1 || (q.length === 2 && q[0].length <= 3)) && v !== m[1] && (v + m[2]).length <= 16 ? m[1] + NB + m[2] : p; }).join("");
  return r.replace(/[^ \n\u2028]+/g, (w) => (w.length > max && !/\d\u00A0/.test(w) ? w.replace(/\u00A0/g, " ") : w));
};
const maxChars = (t) => (lines(t) > 1 && typeof t.fontSize === "number" ? Math.floor(t.width / (t.fontSize * 0.56)) : 0);
const isBreak = /([^\s.!?:;])\n(?=[а-яёa-z«(])/g;
const twins = (p) => { if (!p || p.layoutMode !== "HORIZONTAL") return null; const k = p.children.filter((c) => c.visible !== false && c.type === "FRAME" && c.layoutPositioning !== "ABSOLUTE"); if (k.length < 2 || k.length !== p.children.filter((c) => c.visible !== false && c.layoutPositioning !== "ABSOLUTE").length) return null; const g = (c) => [c.cornerRadius, vis(c).length, c.strokes.length].join(); return k[0].width > 100 && vis(k[0]).length && !vis(k[0]).some((f) => f.type === "IMAGE") && k.every((c) => g(c) === g(k[0]) && "children" in c && c.children.length) ? k : null; };
