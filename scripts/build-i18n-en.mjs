// يبني js/aq-en.js: القاموس (scripts/i18n-en-dict.mjs) + أسماء المناطق من js/aq-areas.js + أسماء أقسام الخدمات.
// التشغيل: node scripts/build-i18n-en.mjs
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm';
import { DICT, PATTERNS } from './i18n-en-dict.mjs';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ctx = { window: {}, console }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/aq-areas.js'), 'utf8'), ctx);
const dict = { ...DICT };
for (const a of (ctx.window.AQAreas && ctx.window.AQAreas.AREAS) || []) if (a.ar && a.en && !dict[a.ar]) dict[a.ar] = a.en;
const LEGAL = {
  en: 'This English translation is provided for convenience. In case of any difference, the Arabic text prevails.',
};
const LEGAL_DEFAULT = 'This translation is provided for convenience. In case of any difference, the Arabic text prevails.';
function gen(lang, d, pats, rtl) {
  const legal = LEGAL[lang] || LEGAL_DEFAULT;
  return `/* ⚠️ ملف مُولَّد (node scripts/build-i18n-en.mjs). واجهة «أنا عقار» بلغة ${lang}: نصوص الواجهة مترجمة مسبقًا فتظهر فورًا،
   وما ليس في القاموس (كعناوين الإعلانات) تكمله أداة الترجمة التلقائية. */
(function () {
  'use strict';
  if (window.__aqI18n) return; window.__aqI18n = '${lang}';
  const LTR = ${!rtl};
  const D = new Map(Object.entries(${JSON.stringify(d)}));
  const P = [${pats.map(([r, s]) => `[${r.toString()}, ${JSON.stringify(s)}]`).join(', ')}];
  const AR = /[\\u0600-\\u06FF]/;
  const norm = (t) => t.replace(/\\s+/g, ' ').trim();
  function tr(t) {
    const k = norm(t); if (!k || !AR.test(k)) return null;
    let r = null;
    if (D.has(k)) r = D.get(k);
    else for (const [re, rep] of P) if (re.test(k)) { r = k.replace(re, rep); break; }
    if (r == null) {
      // تركيب: «دبي (573)» و«دبي · فيلا» و«2 غرف · 2 حمام»
      let m = k.match(/^(.+?) \\(([\\d,]+)\\)$/);
      if (m) { const b = tr(m[1]) || (AR.test(m[1]) ? null : m[1]); if (b) r = b + ' (' + m[2] + ')'; }
      else if (k.includes(' · ')) {
        const parts = k.split(' · ').map((x) => tr(x) || (AR.test(x) ? null : x));
        if (parts.every((x) => x != null)) r = parts.join(' · ');
      } else if (/ ·$/.test(k)) { const b = tr(k.slice(0, -2)); if (b) r = b + ' ·'; }
      else if (/^، /.test(k)) { const b = tr(k.slice(2)); if (b) r = ', ' + b; }
    }
    // الفارسية والأردية تُكتبان بالحروف العربية، فلا نشترط خلوّ الترجمة منها
    return r != null && r !== k && (!LTR || !AR.test(r)) ? r : null;
  }
  const mine = new WeakMap(); // ما كتبناه نحن، حتى لا نترجم ترجمتنا مرة أخرى
  function textNode(n) {
    const v = n.nodeValue; if (mine.get(n) === v) return;
    const r = tr(v); if (r == null) return;
    const lead = v.match(/^\\s*/)[0], trail = v.match(/\\s*$/)[0];
    const nv = lead + r + trail; if (nv !== v) { mine.set(n, nv); n.nodeValue = nv; }
    // ترجمة مراجعة: لا تعيد أداة الترجمة التلقائية ترجمتها
    const p = n.parentElement; if (p && p.childNodes.length === 1 && p.classList && !p.classList.contains('notranslate')) p.classList.add('notranslate');
  }
  const ATTRS = ['placeholder', 'title', 'aria-label'];
  function el(e) {
    if (e.closest && e.closest('script,style,[contenteditable="true"],.notranslate')) return;
    for (const a of ATTRS) { const v = e.getAttribute && e.getAttribute(a); if (v && e.getAttribute('data-aq-t-' + a) !== v) { const r = tr(v); if (r != null) { e.setAttribute('data-aq-t-' + a, r); e.setAttribute(a, r); } } }
    if (LTR && e.style) { if (e.style.textAlign === 'right') e.style.textAlign = 'left'; if (e.style.direction === 'rtl') e.style.direction = 'ltr'; }
    if (LTR && e !== document.documentElement && e.getAttribute && e.getAttribute('dir') === 'rtl') e.setAttribute('dir', 'ltr');
    if (e.tagName === 'INPUT' && (e.type === 'button' || e.type === 'submit') && e.value) { const r = tr(e.value); if (r != null) e.value = r; }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) { if (root.parentElement && !root.parentElement.closest('script,style,.notranslate')) textNode(root); return; }
    if (root.nodeType !== 1) return;
    el(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => n.nodeType === 1 && /^(SCRIPT|STYLE)$/.test(n.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT
    });
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) textNode(n); else el(n); }
  }
  document.documentElement.setAttribute('lang', '${lang}'); document.documentElement.setAttribute('dir', LTR ? 'ltr' : 'rtl');
  document.documentElement.classList.add('aq-i18n', 'aq-${lang}');
  const t = document.querySelector('title'); if (t) { const r = tr(t.textContent.split('|')[0]); if (r) t.textContent = r + ' | AnaAqar'; }
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') textNode(m.target);
      else if (m.type === 'attributes') el(m.target);
      else m.addedNodes.forEach(walk);
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['dir']) });
  if (document.body) walk(document.body);
  // قواعد CSS المكتوبة للعربية: محاذاة يمين واتجاه rtl ← يسار وltr
  const flipped = new WeakSet();
  function flipSheets() {
    if (!LTR) return;
    for (const sh of document.styleSheets) {
      if (flipped.has(sh)) continue;
      let rules; try { rules = sh.cssRules; } catch (e) { continue; }
      flipped.add(sh);
      (function f(list) { for (const r of list) {
        if (r.style) {
          if (r.style.textAlign === 'right') r.style.textAlign = 'left';
          if (r.style.direction === 'rtl') r.style.direction = 'ltr';
          // خط التمييز الجانبي (border-right وحده) ينتقل إلى اليسار
          const br = r.style.borderRight, bl = r.style.borderLeft;
          if (br && !bl && !r.style.borderTop) { r.style.borderLeft = br; r.style.borderRight = ''; }
          else if (r.style.borderRightWidth && !r.style.borderLeftWidth && !r.style.borderTopWidth) { r.style.borderLeft = r.style.borderRightWidth + ' ' + r.style.borderRightStyle + ' ' + r.style.borderRightColor; r.style.borderRight = ''; }
        }
        if (r.cssRules) f(r.cssRules);
      } })(rules);
    }
  }
  // الصفحات القانونية: تنبيه أن النص العربي هو المرجع
  function legalNote() {
    if (!/(privacy-policy|terms-of-service|ad-rules|account-deletion)\.html$/.test(location.pathname) || document.getElementById('aqEnLegal')) return;
    const n = document.createElement('div'); n.id = 'aqEnLegal'; n.className = 'notranslate';
    n.style.cssText = 'margin:12px auto;max-width:900px;padding:10px 14px;border:1px solid #fde68a;background:#fffbeb;color:#92400e;border-radius:10px;font-size:13px;line-height:1.6';
    n.textContent = ${JSON.stringify(legal)};
    const h = document.querySelector('h1'); const box = h && h.closest('header, section, div');
    if (box && box.parentNode && box !== document.body) box.parentNode.insertBefore(n, box.nextSibling);
    else document.body.insertBefore(n, document.body.firstChild);
  }
  const ready = () => { walk(document.body); flipSheets(); legalNote(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  window.addEventListener('load', flipSheets);
  window.AQI18n = { lang: '${lang}', tr };
  if ('${lang}' === 'en') window.AQEn = window.AQI18n;
})();
`;
}
fs.mkdirSync(path.join(ROOT, 'js/i18n'), { recursive: true });
const RTL = { fa: 1, ur: 1 };
const crypto = await import('node:crypto');
const hash = crypto.createHash('sha1');
const en = gen('en', dict, PATTERNS, false);
fs.writeFileSync(path.join(ROOT, 'js/aq-en.js'), en);
fs.writeFileSync(path.join(ROOT, 'js/i18n/en.js'), en); hash.update(en);
console.log('en', Object.keys(dict).length);
// بقية اللغات: scripts/i18n/<lang>.json (مفتاحها النص الإنجليزي) — تولّدها ‎.github/workflows/i18n.yml‎
const TDIR = path.join(ROOT, 'scripts/i18n');
const langs = [];
if (fs.existsSync(TDIR)) for (const f of fs.readdirSync(TDIR).sort()) {
  if (!f.endsWith('.json')) continue;
  const lang = f.replace(/\.json$/, '');
  const T = JSON.parse(fs.readFileSync(path.join(TDIR, f), 'utf8'));
  const d = {};
  for (const [ar, e] of Object.entries(dict)) if (T[e]) d[ar] = T[e];
  if (T.__legal) LEGAL[lang] = T.__legal;
  const out = gen(lang, d, [], !!RTL[lang]);
  fs.writeFileSync(path.join(ROOT, 'js/i18n/' + lang + '.js'), out); hash.update(out); langs.push(lang);
  console.log(lang, Object.keys(d).length);
}
// رقم نسخة القواميس داخل js/aq-lang.js ليتحدّث الكاش عند كل بناء
const v = hash.digest('hex').slice(0, 8);
const lp = path.join(ROOT, 'js/aq-lang.js');
let L = fs.readFileSync(lp, 'utf8');
L = L.replace(/const I18N_V = '[^']*';/, `const I18N_V = '${v}';`).replace(/const I18N_LANGS = '[^']*';/, `const I18N_LANGS = '${['en', ...langs].join(',')}';`);
fs.writeFileSync(lp, L);
console.log('i18n version', v);
