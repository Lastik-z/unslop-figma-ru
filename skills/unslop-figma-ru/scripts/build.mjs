#!/usr/bin/env node
// Собирает готовый код для use_figma: node build.mjs <scan|fix|check> --root 1:2 [--passport файл.md] [--extra '{"ops":["spaces"]}' или файл.json]
import fs from "node:fs"; import path from "node:path"; import { fileURLToPath } from "node:url";
const dir = path.dirname(fileURLToPath(import.meta.url)), [mode, ...a] = process.argv.slice(2);
const opt = (k) => { const i = a.indexOf("--" + k); return i < 0 ? null : a[i + 1]; };
const root = opt("root");
if (!["scan", "fix", "check"].includes(mode) || !/^I?\d+:\d+(;\d+:\d+)*$/.test((root || "").replace(/-/g, ":"))) { console.error("Нужно: build.mjs scan|fix|check --root 12:34"); process.exit(1); }
const readCfg = (f) => { const m = fs.readFileSync(f, "utf8").match(/```json\r?\n([\s\S]*?)```/); if (!m) { console.error("Нет блока json: " + f); process.exit(1); } try { return JSON.parse(m[1]); } catch (e) { console.error("Ошибка в настройках " + f + ": " + e.message); process.exit(1); } };
// Порядок: стандартные, my-rules.md (или пример), паспорт проекта, --extra. Списки слов складываются, остальное заменяется.
const LISTS = ["stamps", "allow", "ignore", "checks", "keep"];
const merge = (a, b) => { const r = { ...a, ...b }; for (const k of LISTS) if (a[k] && b[k]) r[k] = [...new Set([...a[k], ...b[k]])]; return r; };
const own = ["my-rules.md", "my-rules.example.md"].map((f) => path.join(dir, "..", f)).find((f) => fs.existsSync(f));
let cfg = { grid: 4, gridAllow: [2, 6, 10], minSize: 12 };
if (own) cfg = merge(cfg, readCfg(own));
const pp = opt("passport"); if (pp) cfg = merge(cfg, readCfg(pp));
const ex = opt("extra"); if (ex) cfg = merge(cfg, JSON.parse(ex.trim().startsWith("{") ? ex : fs.readFileSync(ex, "utf8")));
if (mode === "fix") { const known = ["spaces", "breaks", "grid", "icons", "type", "color", "cards"], ops = cfg.ops || []; for (const o of ops) if (!known.includes(o)) { console.error("Неизвестная правка: " + o); process.exit(1); } cfg.ops = ops; }
const rd = (f) => fs.readFileSync(path.join(dir, f + ".js"), "utf8");
let code = rd("lib") + (mode === "fix" ? rd("fix") + rd("check") + "return { ...result, check: report };\n" : mode === "check" ? rd("check") + "return report;\n" : rd("scan"));
code = code.replace("__CONFIG__", () => JSON.stringify(cfg)).replace("__ROOT__", root.replace(/-/g, ":")).replace(/^\s+/gm, "");
if (code.length > 50000) { console.error("Код длиннее 50 000 знаков: разделите тексты на два запуска"); process.exit(1); }
process.stdout.write(code);
