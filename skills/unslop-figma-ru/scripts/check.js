const bad = {}, seen = collect(root), put = (r, n, t) => { const b = (bad[r] = bad[r] || { count: 0, examples: [] }); b.count++; if (b.examples.length < 5) b.examples.push([n.id, String(t).slice(0, 70)]); };
const box = (n) => n.absoluteBoundingBox, RB = box(root);
const bgOf = (n) => { for (let p = n.parent; p && p.type !== "PAGE" && p.type !== "SECTION"; p = p.parent) { const f = vis(p); if (f.some((x) => x.type === "IMAGE")) return "photo"; const s = [...f].reverse().find((x) => (x.type === "SOLID" && (x.opacity === undefined ? 1 : x.opacity) > 0.9) || (x.type.startsWith("GRADIENT") && x.gradientStops.every((q) => q.color.a > 0.9))); if (s) return s.type === "SOLID" ? s.color : s.gradientStops[Math.floor(s.gradientStops.length / 2)].color; const im = p.children && p.children.find((c) => c !== n && c.visible !== false && vis(c).some((x) => x.type === "IMAGE") && c.width > p.width * 0.4); if (im) return "photo"; } return null; };
let photo = 0;
for (const { n } of seen) {
  const b = box(n); if (!b) continue;
  if (n.type === "TEXT" && n.characters.trim()) {
    const p = n.parent, q = box(p);
    if (p !== root && q && !["GROUP"].includes(p.type) && (b.x + b.width > q.x + q.width + 2 || b.y + b.height > q.y + q.height + 2 || b.x < q.x - 2)) put("текст вылез за блок", n, n.characters);
    if (b.x < RB.x - 1 || b.x + b.width > RB.x + RB.width + 1) put("текст за краем экрана", n, n.characters);
    if (typeof n.fontSize === "number" && lines(n) > 1 && n.textAutoResize !== "WIDTH_AND_HEIGHT" && n.fontName !== figma.mixed) {
      const w = n.characters.split(/[ \n\u2028]/).flatMap((x) => x.split(/(?<=-)/)).sort((a, c) => c.length - a.length)[0];
      if (w.length * n.fontSize * 0.62 > n.width) { try { await figma.loadFontAsync(n.fontName); } catch (e) { continue; } const t = figma.createText(); t.fontName = n.fontName; t.fontSize = n.fontSize; t.textCase = n.textCase === figma.mixed ? "ORIGINAL" : n.textCase; if (n.letterSpacing !== figma.mixed) t.letterSpacing = n.letterSpacing; t.textAutoResize = "WIDTH_AND_HEIGHT"; t.characters = w; const tw = t.width; t.remove(); if (tw > n.width + 0.5) put("слово рвётся посередине", n, w.replace(/\u00A0/g, " ")); }
    }
    const f = vis(n)[0];
    if (f && f.type === "SOLID" && typeof n.fontSize === "number" && n.fontSize < 120 && !(f.opacity < 0.3)) { const g = bgOf(n); if (g === "photo") photo++; else if (g) { let a = f.opacity === undefined ? 1 : f.opacity; for (let p = n; p && p !== root && !(p !== n && vis(p).length); p = p.parent) a *= p.opacity === undefined ? 1 : p.opacity; const c = { r: f.color.r * a + g.r * (1 - a), g: f.color.g * a + g.g * (1 - a), b: f.color.b * a + g.b * (1 - a) }, x = lum(c), y = lum(g), k = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05), need = n.fontSize >= 24 || (n.fontSize >= 18.5 && n.fontWeight >= 700) ? 3 : 4.5; if (k < need - 0.05) put("слабый контраст", n, k.toFixed(1) + " : 1, " + hex(c) + " на " + hex(g) + ", " + n.characters.slice(0, 25)); } }
  }
  if ("children" in n && n.type !== "INSTANCE" && !["COMPONENT_SET", "BOOLEAN_OPERATION"].includes(n.type)) {
    const k = n.children.filter((c) => c.visible !== false && c.layoutPositioning !== "ABSOLUTE" && box(c) && (c.type === "TEXT" || ("children" in c && c.findOne((x) => x.type === "TEXT"))));
    if (k.length > 1 && k.length < 40) for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) { const a = box(k[i]), c = box(k[j]), ox = Math.min(a.x + a.width, c.x + c.width) - Math.max(a.x, c.x), oy = Math.min(a.y + a.height, c.y + c.height) - Math.max(a.y, c.y); if (ox > 3 && oy > 3) put("блоки накладываются", k[i], k[i].name + " и " + k[j].name); }
    const t = twins(n); if (t) { const h = t.map((c) => c.height); if (Math.max(...h) - Math.min(...h) > 2) put("соседние карточки разной высоты", n, h.map(Math.round).join(", ")); }
  }
}
const report = { checked: seen.length, problems: bad, textsOnPhoto: photo };
