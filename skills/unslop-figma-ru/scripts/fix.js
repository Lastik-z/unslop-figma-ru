const OPS = new Set(C.ops), done = {}, skipped = {}, ids = new Set(), byId = {};
const ok = (r, n) => { done[r] = (done[r] || 0) + 1; ids.add(n.id); }, no = (r) => { skipped[r] = (skipped[r] || 0) + 1; };
const page = (() => { let p = root; while (p.type !== "PAGE") p = p.parent; return p; })();
await figma.setCurrentPageAsync(page);
const src = root;
if (C.copy) {
  if (/^COMPONENT/.test(root.type)) return { error: "Это главный компонент: копию не делаю, правьте на месте после согласия" };
  const y = root.absoluteTransform[1][2], c = root.clone(); page.appendChild(c);
  c.x = Math.max(...page.children.filter((x) => x !== c).map((x) => x.x + x.width)) + 200; c.y = y; c.name = root.name + " – после unslop"; root = c;
}
(function pair(a, b) { byId[a.id] = b; if ("children" in a) a.children.forEach((x, i) => b.children[i] && pair(x, b.children[i])); })(src, root);
for (const i of [...skipIds]) if (byId[i]) skipIds.add(byId[i].id);
const all = collect(root);
const fonts = new Map(); for (const { n } of all) if (n.type === "TEXT" && n.characters.length) for (const f of n.getRangeAllFontNames(0, n.characters.length)) fonts.set(JSON.stringify(f), f);
const lost = new Set(); await Promise.all([...fonts].map(([k, f]) => figma.loadFontAsync(f).catch(() => lost.add(k))));
const canEdit = (t) => !t.characters.length || !lost.size || t.getRangeAllFontNames(0, t.characters.length).every((f) => !lost.has(JSON.stringify(f)));
for (const i of C.remove || []) if (byId[i] && !byId[i].removed) { byId[i].remove(); done["удалено"] = (done["удалено"] || 0) + 1; }
const live = all.filter((o) => !o.n.removed);
for (const [i, s] of Object.entries(C.texts || {})) { const t = byId[i]; if (t && t.type === "TEXT" && canEdit(t)) { t.characters = s; ok("тексты", t); } else no("текст " + i); }
for (const [i, h] of Object.entries(C.fills || {})) if (byId[i]) { byId[i].fills = [{ type: "SOLID", color: rgb(h) }]; ok("заливки", byId[i]); }
const PAL = (C.palette || []).map(rgb), snap = (c) => { let b = c, d = 0.18; for (const p of PAL) { const e = Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b); if (e < d) { d = e; b = p; } } return { r: b.r, g: b.g, b: b.b }; };
const near = (s) => { if (s > Math.max(...C.sizes) * 1.3) return s; const p = C.sizes.filter((x) => s < 24 || x <= s * 1.07), q = p.length ? p : C.sizes; return q.reduce((a, b) => (Math.abs(b - s) < Math.abs(a - s) || (Math.abs(b - s) === Math.abs(a - s) && b > a) ? b : a)); };
if (OPS.has("icons") && !C.stroke) { OPS.delete("icons"); no("обводка не задана в настройках"); }
if (OPS.has("type") && !C.sizes) no("шкала размеров не задана в настройках");
for (const o of live) {
  const n = o.n, inst = o.inst;
  if (n.type === "TEXT" && !canEdit(n)) no("нет шрифта");
  else if (n.type === "TEXT") {
    if (OPS.has("type") && C.sizes && typeof n.fontSize === "number" && !C.sizes.includes(n.fontSize)) {
      if (inst || n.textStyleId || bound(n, "fontSize")) no("размер задан стилем или компонентом");
      else { const a = n.fontSize, b = near(a), l = n.lineHeight; if (b !== a) { const one = lines(n) === 1 && !auto(n.parent) && n.textAutoResize !== "WIDTH_AND_HEIGHT" && n.textAlignHorizontal === "LEFT"; n.fontSize = b; if (one) n.textAutoResize = "WIDTH_AND_HEIGHT"; if (l.unit === "PIXELS") n.lineHeight = { unit: "PIXELS", value: Math.round((l.value * b) / a) }; ok("размер шрифта", n); } }
    }
    if (OPS.has("breaks") && n.characters.match(isBreak)) {
      const w = n.width, p = n.parent, s = n.characters;
      for (let i = s.length - 1; i > 0; i--) if (s[i] === "\n" && /\S/.test(s[i - 1]) && /[а-яёa-z«(]/i.test(s[i + 1] || "")) { if (s[i - 1] !== "-") n.insertCharacters(i, " ", "BEFORE"); const j = s[i - 1] !== "-" ? i + 1 : i; n.deleteCharacters(j, j + 1); }
      if (n.textAutoResize === "WIDTH_AND_HEIGHT") { n.textAutoResize = "HEIGHT"; if (!inst && auto(p) && p.layoutMode === "VERTICAL" && p.layoutSizingHorizontal !== "HUG") n.layoutSizingHorizontal = "FILL"; else n.resize(Math.ceil(auto(p) ? w : Math.max(w, Math.min(w * 1.15, p.width - n.x))) + 1, n.height); }
      ok("ручные переносы", n);
    }
    if (OPS.has("spaces") && /\S[ \u00A0]{2,}\S/.test(n.characters)) { for (let i = n.characters.length - 1; i > 0; i--) if (/[ \u00A0]/.test(n.characters[i]) && /[ \u00A0]/.test(n.characters[i - 1])) n.deleteCharacters(i, i + 1); ok("двойные пробелы", n); }
    if (OPS.has("spaces")) { const a = n.characters, b = fixSpaces(a, maxChars(n)); if (a !== b && a.length === b.length) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) { n.insertCharacters(i, b[i], i ? "BEFORE" : "AFTER"); n.deleteCharacters(i + 1, i + 2); } ok("неразрывные пробелы", n); } }
  }
  if (OPS.has("color") && !C.keepGradients && !LOGO.test(n.name) && topGrad(n)) {
    const fs = vis(n), g = topGrad(n);
    if (g && !fs.some((f) => f.type === "IMAGE")) {
      if (inst || n.fillStyleId) no("цвет задан стилем или компонентом");
      else { const st = [...g.gradientStops].sort((a, b) => a.position - b.position).map((s) => s.color), light = st.every((c) => lum(c) > 0.7); const c = n.type === "TEXT" ? st.reduce((a, b) => (lum(b) < lum(a) ? b : a)) : light || (n.width > 600 && st.some((c) => lum(c) > 0.7)) ? st.reduce((a, b) => (lum(b) > lum(a) ? b : a)) : st[Math.floor(st.length / 2)]; n.fills = [{ type: "SOLID", color: snap(c) }]; ok("градиент в ровный цвет", n); }
    }
  }
  if (OPS.has("color") && n.type !== "TEXT" && n.effects && n.effects.length) {
    const e = n.effects.filter((x) => x.type !== "DROP_SHADOW" && x.type !== "INNER_SHADOW" ? true : x.type === "DROP_SHADOW" && x.radius < 40 && !(x.radius >= 8 && hsv(x.color).s > 0.35 && hsv(x.color).v > 0.3));
    if (e.length !== n.effects.length) { if (inst || n.effectStyleId) no("тень задана стилем или компонентом"); else { n.effects = e; ok("свечение и тяжёлые тени", n); } }
  }
  if (inst) continue;
  if (OPS.has("grid") && auto(n)) for (const k of ["paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "itemSpacing"]) { if (k === "itemSpacing" && (n.layoutMode === "GRID" || n.primaryAxisAlignItems === "SPACE_BETWEEN")) continue; if (/Top|Bottom/.test(k) && n.parent.layoutMode === "GRID") continue; const v = n[k]; if (v > 1.5 && v < 64 && v % C.grid && !C.gridAllow.includes(v)) { if (bound(n, k)) no("отступ задан переменной"); else { n[k] = Math.max(C.grid, Math.round(v / C.grid) * C.grid); ok("отступы по сетке", n); } } }
  if (OPS.has("icons") && /^(VECTOR|LINE|ELLIPSE|BOOLEAN_OPERATION)$/.test(n.type) && n.width <= 32 && n.height <= 32 && n.strokes.length && typeof n.strokeWeight === "number" && Math.abs(n.strokeWeight - C.stroke) > 0.02 && !LOGO.test(n.name + n.parent.name)) { if (bound(n, "strokeWeight")) no("обводка задана переменной"); else { n.strokeWeight = C.stroke; ok("обводка иконок", n); } }
}
if (OPS.has("cards")) for (const { n, inst } of live) {
  if (inst || n.removed) continue;
  { const k = twins(n); if (k) { const w = k.map((c) => c.width); if (n.layoutMode === "HORIZONTAL" && n.layoutWrap !== "WRAP" && n.layoutSizingHorizontal !== "HUG" && Math.max(...w) - Math.min(...w) > 2 && Math.max(...w) / Math.min(...w) < 1.35) { for (const c of k) c.layoutSizingHorizontal = "FILL"; ok("ширина карточек", n); } if (Math.max(...k.map((c) => c.height)) - Math.min(...k.map((c) => c.height)) > 2 && n.layoutMode === "HORIZONTAL") { for (const c of k) if (auto(c)) c.layoutSizingVertical = "HUG"; for (const c of k) c.layoutSizingVertical = "FILL"; ok("высота карточек", n); } } }
}
const map = {}; for (const i of C.want || []) if (byId[i]) map[i] = byId[i].id;
const result = { root: root.id, name: root.name, done, skipped, map, mutatedNodeIds: ids.size > 60 ? ids.size + " слоёв внутри " + root.id : [...ids] };
