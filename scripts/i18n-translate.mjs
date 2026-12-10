// يترجم نصوص الواجهة (من القاموس الإنجليزي المراجَع) إلى بقية لغات الموقع، ويحفظها في scripts/i18n/<lang>.json
// يعمل في GitHub Actions (.github/workflows/i18n.yml). تراكمي: لا يترجم إلا النصوص الجديدة.
// التشغيل: node scripts/i18n-translate.mjs [lang1,lang2,...]
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { DICT } from './i18n-en-dict.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/aq-areas.js'), 'utf8'), ctx);
const en = new Set(Object.values(DICT));
for (const a of (ctx.window.AQAreas && ctx.window.AQAreas.AREAS) || []) if (a.en) en.add(a.en);
const SOURCES = [...en].filter((s) => s && /[A-Za-z]/.test(s));
SOURCES.push('This translation is provided for convenience. In case of any difference, the Arabic text prevails.');
const ALL = 'ru,zh-CN,fr,es,it,de,tr,fa,ur,hi,sq,bs,bg,hr,cs,da,nl,fil,fi,el,hu,id,ja,ko,no,pl,pt,ro,sv,th,uk,vi';
const API = { fil: 'tl' };
const langs = (process.argv[2] || ALL).split(',').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// أسماء ثابتة لا تُترجم
const KEEP = /\b(AnaAqar|WhatsApp|Trakheesi|RERA|DLD|DTCM|ROI|BRN|ORN|PDF|QR|CRM|AED|USD|EUR|GBP|SAR|EGP|Matterport|Kuula|YouTube|Supabase|Cloudflare|Google)\b/g;

// نفس خدمة أداة الترجمة في المتصفح: عدة نصوص في طلب واحد، وكل نص يعود في مكانه
async function translateBatch(texts, tl) {
  const body = new URLSearchParams(); texts.forEach((t) => body.append('q', t));
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      const r = await fetch(`https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${tl}&format=text`, {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body,
      });
      if (r.status === 429 || r.status >= 500) { await sleep(4000 * (attempt + 1)); continue; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      let j = await r.json();
      if (!Array.isArray(j)) j = [j];
      return j.map((x) => (Array.isArray(x) ? x[0] : x)).map((x) => (typeof x === 'string' ? x : ''));
    } catch (e) { if (attempt === 5) throw e; await sleep(3000 * (attempt + 1)); }
  }
  return [];
}
// نحمي الأسماء الثابتة من الترجمة
function protect(s) { const m = []; const t = s.replace(KEEP, (x) => { m.push(x); return `[[${m.length - 1}]]`; }); return { t, m }; }
function restore(s, m) { return s.replace(/\[\[\s*(\d+)\s*\]\]/g, (_, i) => m[+i] ?? _); }

fs.mkdirSync(path.join(ROOT, 'scripts/i18n'), { recursive: true });
for (const lang of langs) {
  const file = path.join(ROOT, 'scripts/i18n', lang + '.json');
  const T = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  const todo = SOURCES.filter((s) => !T[s]);
  let done = 0;
  for (let i = 0; i < todo.length;) {
    const batch = []; let len = 0;
    while (i < todo.length && batch.length < 100 && len + todo[i].length < 4500) { batch.push(todo[i]); len += todo[i].length + 1; i++; }
    const prot = batch.map(protect);
    let res = await translateBatch(prot.map((p) => p.t), API[lang] || lang);
    if (!res || res.length !== batch.length) { console.log(lang, 'batch mismatch', batch.length, res && res.length); res = []; }
    batch.forEach((src, k) => { const v = restore((res[k] || '').trim(), prot[k].m); if (v) { T[src] = v; done++; } });
    await sleep(350);
  }
  T.__legal = T['This translation is provided for convenience. In case of any difference, the Arabic text prevails.'] || T.__legal;
  const sorted = Object.fromEntries(Object.entries(T).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(file, JSON.stringify(sorted, null, 0).replace(/","/g, '",\n"') + '\n');
  console.log(lang, 'new', done, 'total', Object.keys(T).length, 'of', SOURCES.length);
}
