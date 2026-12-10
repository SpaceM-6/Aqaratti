/* لغة الموقع في «أنا عقار»: تحميل أداة الترجمة بسرعة، وتبديل اللغة دون إعادة تحميل الصفحة،
   وذاكرة ترجمة محلية تجعل كل صفحة سبق ترجمتها تظهر بلغة الزائر فورًا في الزيارات التالية.
   - الإنجليزية: قاموس مراجَع (js/aq-en.js) + الذاكرة + الترجمة التلقائية لما بقي.
   - بقية اللغات: الذاكرة أولًا (فوري)، ثم الترجمة التلقائية لما لم يُترجَم بعد، وتُحفظ نتيجتها للمرة القادمة.
   يُحمَّل من supabase-client.js في كل الصفحات. */
(function () {
  'use strict';
  if (window.__aqLang) return; window.__aqLang = 1;

  const GT_SRC = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
  const LANGS = 'ar,en,ru,zh-CN,fr,es,it,de,tr,fa,ur,hi,sq,bs,bg,hr,cs,da,nl,fil,fi,el,hu,id,ja,ko,no,pl,pt,ro,sv,th,uk,vi';
  const RTL = { ar: 1, fa: 1, ur: 1 };
  // اللغات التي لها واجهة مترجمة مسبقًا (js/i18n/<lang>.js) — يحدّثها scripts/build-i18n-en.mjs
  const I18N_V = 'c21d32b9';
  const I18N_LANGS = 'en,bg,bs,cs,da,de,el,es,fa,fi,fil,fr,hi,hr,hu,id,it,ja,ko,nl,no,pl,pt,ro,ru,sq,sv,th,tr,uk,ur,vi,zh-CN';
  const AR = /[؀-ۿ]/;
  const norm = (t) => (t || '').replace(/\s+/g, ' ').trim();
  const ls = {
    get: (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } },
  };
  let LANG = ls.get('anaaqar_lang_code') || 'ar';

  // ---------- أداة الترجمة ----------
  function hint(rel, href, as) {
    if (document.querySelector('link[href="' + href + '"]')) return;
    const l = document.createElement('link'); l.rel = rel; l.href = href; if (as) l.as = as;
    if (rel === 'preconnect') l.crossOrigin = '';
    document.head.appendChild(l);
  }
  function warmUp() {
    ['https://translate.google.com', 'https://translate.googleapis.com', 'https://translate-pa.googleapis.com', 'https://www.gstatic.com']
      .forEach((h) => hint('preconnect', h));
    hint('preload', GT_SRC, 'script');
  }
  function onBody(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }
  function ensureGT() {
    warmUp();
    if (typeof window.googleTranslateElementInit !== 'function') {
      window.googleTranslateElementInit = function () {
        try {
          new google.translate.TranslateElement({ pageLanguage: 'ar', includedLanguages: LANGS, autoDisplay: false }, 'google_translate_element');
        } catch (e) {}
      };
    }
    onBody(() => {
      if (!document.getElementById('google_translate_element')) {
        const d = document.createElement('div'); d.id = 'google_translate_element'; d.style.display = 'none'; document.body.appendChild(d);
      }
      if (window.__aqGT || document.querySelector('script[src*="translate_a/element.js"]')) return;
      window.__aqGT = 1;
      const s = document.createElement('script'); s.src = GT_SRC; s.async = true; document.head.appendChild(s);
    });
  }
  window.aqLoadTranslate = window.aqLoadTranslate || ensureGT;

  function setCookie(code) {
    const v = code === 'ar' ? '' : '/ar/' + code;
    const exp = code === 'ar' ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '';
    const host = location.hostname, root = host.replace(/^www\./, '');
    ['', '; domain=' + host, '; domain=.' + root].forEach((d) => { document.cookie = 'googtrans=' + v + '; path=/' + d + exp + '; SameSite=Lax'; });
  }

  // ---------- ذاكرة الترجمة ----------
  const MAX = 6000;
  let C = {}, KEY = '', dirty = false;
  function loadCache() {
    KEY = 'aq_tc2_' + LANG;
    try { Object.keys(localStorage).forEach((k) => { if (/^aq_tc_/.test(k)) localStorage.removeItem(k); }); } catch (e) {}
    try { C = JSON.parse(ls.get(KEY) || '{}') || {}; } catch (e) { C = {}; }
  }
  function saveCache() {
    if (!dirty) return; dirty = false;
    let keys = Object.keys(C);
    if (keys.length > MAX) { const drop = keys.slice(0, keys.length - MAX); drop.forEach((k) => delete C[k]); keys = null; }
    if (!ls.set(KEY, JSON.stringify(C))) { // امتلأت المساحة: نُبقي النصف الأحدث
      const k2 = Object.keys(C); k2.slice(0, k2.length >> 1).forEach((k) => delete C[k]); ls.set(KEY, JSON.stringify(C));
    }
  }

  // كل ترجمة تُحفظ يجب أن تكون فعلًا بخط اللغة المختارة (حتى لا تُحفظ كلمة بلغة أخرى)
  const SCRIPT = { 'zh-CN': /[\u4e00-\u9fff]/, ja: /[\u3040-\u30ff\u4e00-\u9fff]/, ko: /[\uac00-\ud7af]/, hi: /[\u0900-\u097f]/, th: /[\u0e00-\u0e7f]/,
    ru: /[\u0400-\u04ff]/, uk: /[\u0400-\u04ff]/, bg: /[\u0400-\u04ff]/, el: /[\u0370-\u03ff]/ };
  function looksRight(t) { const re = SCRIPT[LANG]; return re ? re.test(t) : /[A-Za-z\u00C0-\u024F]/.test(t); }

  const SKIP = 'script,style,noscript,textarea,code,pre,[contenteditable="true"]';
  const watched = []; // عناصر ورقية فيها نص عربي، لالتقاط ترجمتها بعد أن تنجزها الأداة
  const seen = new WeakSet();
  function applyText(n) {
    const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    const v = n.nodeValue, k = norm(v);
    if (!k || !AR.test(k)) return;
    const t = C[k];
    if (t) {
      const lead = v.match(/^\s*/)[0], trail = v.match(/\s*$/)[0];
      n.nodeValue = lead + t + trail;
      // العنصر صار بلغة الزائر: لا داعي لترجمته مرة أخرى
      if (p.childNodes.length === 1 && !p.closest('.notranslate')) p.classList.add('notranslate');
      return;
    }
    if (p.childNodes.length === 1 && !seen.has(p) && watched.length < 4000) {
      seen.add(p); watched.push([p, k]);
    }
  }
  function walk(root) {
    if (!root) return;
    if (root.nodeType === 3) return applyText(root);
    if (root.nodeType !== 1 || root.closest && root.closest(SKIP)) return;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    let n; while ((n = w.nextNode())) applyText(n);
  }
  function harvest() {
    let got = 0;
    for (let i = watched.length - 1; i >= 0; i--) {
      const [el, k] = watched[i];
      if (!el.isConnected) { watched.splice(i, 1); continue; }
      // الأداة تضع الترجمة داخل <font>؛ لا نأخذ إلا ما ترجمته هي، لا ما غيّره كود الصفحة
      if (!el.firstElementChild || el.firstElementChild.tagName !== 'FONT') continue;
      const t = norm(el.textContent);
      if (t && !AR.test(t) && t !== k && looksRight(t)) { C[k] = t; dirty = true; got++; watched.splice(i, 1); }
    }
    if (got) saveCache();
  }
  function startCache() {
    loadCache();
    const mo = new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') applyText(m.target);
        else m.addedNodes.forEach((n) => { if (!(n.nodeType === 1 && n.tagName === 'FONT')) walk(n); });
      }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    if (document.body) walk(document.body);
    document.addEventListener('DOMContentLoaded', () => walk(document.body));
    // التقاط ما تترجمه الأداة: كثيفًا في الدقيقة الأولى ثم على مهل
    let ticks = 0;
    const iv = setInterval(() => { harvest(); if (++ticks > 40) { clearInterval(iv); setInterval(harvest, 8000); } }, 1500);
    addEventListener('pagehide', () => { harvest(); saveCache(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) { harvest(); saveCache(); } });
  }

  function loadDict(code) {
    if (I18N_LANGS.split(',').indexOf(code) < 0 || document.querySelector('script[data-aq-i18n]')) return;
    const s = document.createElement('script'); s.src = '/js/i18n/' + code + '.js?v=' + I18N_V; s.async = false; s.setAttribute('data-aq-i18n', code);
    document.head.appendChild(s);
  }

  function activate(code) {
    document.documentElement.setAttribute('dir', RTL[code] ? 'rtl' : 'ltr');
    loadDict(code);
    startCache();
    ensureGT();
  }

  // إعادة تحميل نظيفة باللغة الجديدة (الوسم في الرابط تقرؤه أداة الترجمة قبل أي شيء)
  function reloadTo(code) {
    const u = location.href.split('#')[0];
    if (code === 'ar') { location.replace(u); return; }
    location.replace(u + '#googtrans(ar|' + code + ')');
    setTimeout(() => location.reload(), 50);
  }

  // ---------- تبديل اللغة دون إعادة تحميل ----------
  window.aqSwitchLanguage = function (code, name, dir) {
    ls.set('anaaqar_lang_code', code); ls.set('anaaqar_lang_name', name || code); ls.set('anaaqar_lang_dir', dir || (RTL[code] ? 'rtl' : 'ltr'));
    setCookie(code);
    // دائمًا صفحة نظيفة باللغة الجديدة: لا تختلط لغتان، والصفحات المحفوظة في الذاكرة تظهر فورًا
    reloadTo(code);
  };

  // أي تغيير مباشر في قائمة أداة الترجمة بعد ترجمة الصفحة: نعيد التحميل باللغة الجديدة كي لا تختلط لغتان
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.classList || !t.classList.contains('goog-te-combo') || !e.isTrusted) return;
    const code = t.value; if (!code || code === LANG) return;
    ls.set('anaaqar_lang_code', code); setCookie(code); reloadTo(code);
  }, true);

  // ---------- عند فتح أي صفحة ----------
  if (LANG && LANG !== 'ar') {
    const m = document.cookie.match(/(?:^|;\s*)googtrans=\/ar\/([^;]+)/);
    if (!m || m[1] !== LANG) setCookie(LANG);
    activate(LANG);
  }
})();
