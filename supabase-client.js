/* ==================== إعداد الاتصال بـ Supabase لموقع AnaAqar ====================
   يُستخدم عبر anon key فقط، وهو آمن للعمل داخل المتصفح لأنه لا يملك صلاحيات إلا ما تسمح
   به سياسات RLS في Postgres. جدول brokers (راجع supabase/schema.sql) للقراءة العامة فقط -
   لا توجد سياسة INSERT/UPDATE/DELETE له، فحتى لو سُرِّب هذا المفتاح لا يمكن الكتابة فيه.
   الكتابة في brokers تتم حصراً عبر مفتاح service_role السرّي من scripts/import-to-supabase.py،
   الذي لا يجب أبداً وضعه في أي ملف يعمل داخل المتصفح مثل هذا الملف. */

// ==================== 🛡️ حماية الواجهة ====================
// 1) منع عرض الموقع داخل إطار (iframe) في مواقع أخرى — يحمي من خداع النقر وانتحال الواجهة.
// 2) إذا نُسخت ملفات الموقع ورُفعت على نطاق آخر، يُحوَّل الزائر تلقائيًا إلى anaaqar.com.
(function aqFrontGuard() {
  try {
    if (window.top !== window.self) {
      window.top.location.replace(window.self.location.href);
      return;
    }
  } catch (e) {
    try { document.documentElement.style.display = 'none'; } catch (_) {}
    return;
  }
  const host = location.hostname;
  const allowed = host === '' || host === 'anaaqar.com' || host === 'www.anaaqar.com' ||
    host === 'localhost' || host === '127.0.0.1' || /\.translate\.goog$/.test(host);
  if (!allowed) {
    location.replace('https://anaaqar.com' + location.pathname.replace(/^\/Aqaratti(?=\/)/i, '') + location.search + location.hash);
  }
})();

// ==================== 📊 إحصاء الزيارات (js/aq-track.js) ====================
(function aqLoadTrack() {
  try {
    if (window.__aqTrack || document.querySelector('script[src*="aq-track.js"]')) return;
    const s = document.createElement('script'); s.src = '/js/aq-track.js?v=1'; s.defer = true; document.head.appendChild(s);
  } catch (e) {}
})();

// ==================== 🌐 لغة الموقع (js/aq-lang.js) ====================
// تحميل أداة الترجمة بسرعة، وتبديل اللغة دون إعادة تحميل، وذاكرة ترجمة تجعل الصفحات تظهر بلغة الزائر فورًا.
(function aqLoadLang() {
  try {
    if (document.querySelector('script[src*="aq-lang.js"]')) return;
    const code = localStorage.getItem('anaaqar_lang_code');
    if (code && code !== 'ar') document.documentElement.setAttribute('dir', localStorage.getItem('anaaqar_lang_dir') || 'ltr');
    const s = document.createElement('script'); s.src = '/js/aq-lang.js?v=7'; s.async = false; document.head.appendChild(s);
  } catch (e) {}
})();

// ==================== 📱 التطبيق بعرض جوال ثابت ====================
// إذا فعّل المستخدم «عرض موقع الكمبيوتر» في كروم، يفتح التطبيق المثبّت (PWA) بعرض كمبيوتر مصغّر
// لأن كروم يتجاهل إعداد العرض في الصفحة. هنا نعيد للتطبيق تخطيط الجوال دائمًا:
// نقيس عرض شاشة الجهاز الحقيقي، ونفعّل قواعد CSS الخاصة بالجوال ونعطّل قواعد الكمبيوتر، ثم نكبّر الصفحة لتملأ الشاشة.
// يعمل داخل التطبيق فقط؛ في المتصفح العادي يبقى اختيار المستخدم كما هو.
(function aqAppMobileLayout() {
  try {
    if (/[?&]source=pwa/.test(location.search)) sessionStorage.setItem('aq_in_app', '1');
  } catch (e) {}
  function inApp() {
    let flag = false;
    try { flag = sessionStorage.getItem('aq_in_app') === '1'; } catch (e) {}
    return flag || !!window.Capacitor || window.navigator.standalone === true ||
      ['standalone', 'fullscreen', 'minimal-ui', 'window-controls-overlay'].some(m => window.matchMedia && matchMedia(`(display-mode: ${m})`).matches);
  }
  const original = new WeakMap();
  const WIDTH_RE = /\((min|max)-width\s*:\s*([\d.]+)px\)/gi;
  function mediaMatchesWidth(text, w) {
    let ok = true, m;
    WIDTH_RE.lastIndex = 0;
    while ((m = WIDTH_RE.exec(text))) {
      const n = parseFloat(m[2]);
      if (m[1].toLowerCase() === 'max' ? w > n : w < n) ok = false;
    }
    return ok;
  }
  function onlyWidthConditions(text) {
    return /(min|max)-width/i.test(text) && !/,/.test(text) &&
      text.replace(WIDTH_RE, '').replace(/\b(only|screen|all|and)\b/gi, '').trim() === '';
  }
  function eachMediaRule(rules, fn) {
    for (const r of Array.from(rules || [])) {
      if (r.type === 4 /* MEDIA_RULE */) { fn(r); eachMediaRule(r.cssRules, fn); }
      else if (r.cssRules) eachMediaRule(r.cssRules, fn);
    }
  }
  let applied = false;
  function apply() {
    const html = document.documentElement;
    html.style.zoom = '';                       // نقيس العرض الحقيقي قبل أي تكبير
    const vw = html.clientWidth;
    const sw = window.screen && screen.width;
    const isPhone = sw && sw <= 900 && (navigator.maxTouchPoints > 0 || (window.matchMedia && matchMedia('(pointer: coarse)').matches));
    const needed = inApp() && isPhone && vw > sw + 40;
    if (!needed && !applied) return;
    for (const sheet of Array.from(document.styleSheets)) {
      let rules; try { rules = sheet.cssRules; } catch (e) { continue; } // ملفات CDN الخارجية لا يمكن قراءتها، ولا تحتاج تعديلًا
      eachMediaRule(rules, r => {
        const orig = original.has(r) ? original.get(r) : r.media.mediaText;
        if (!onlyWidthConditions(orig)) return;
        original.set(r, orig);
        const target = needed ? (mediaMatchesWidth(orig, sw) ? 'all' : 'not all') : orig;
        if (r.media.mediaText !== target) r.media.mediaText = target;
      });
    }
    document.documentElement.style.zoom = needed ? String(vw / sw) : '';
    document.documentElement.classList.toggle('aq-app-forced-mobile', needed);
    applied = needed;
  }
  function run() { try { apply(); } catch (e) { console.warn('app layout', e); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run); else run();
  window.addEventListener('load', run);
  window.addEventListener('orientationchange', () => setTimeout(run, 300));
})();

const SUPABASE_URL = 'https://mejkpckkdbmczzypzkkr.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1lamtwY2trZGJtY3p6eXB6a2tyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc3ODMxNzUsImV4cCI6MjEwMzM1OTE3NX0.e9DqA9JRjhH-scSYwNue6XqowK0u1bMHEOcrcJjZwjo';

const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ==================== 🛡️ حماية التسجيل والدخول من الروبوتات (Cloudflare Turnstile) ====================
// كل طلب إنشاء حساب أو دخول أو رمز أو استعادة كلمة مرور يحمل رمز تحقق من Turnstile تلقائيًا،
// فتتحقق منه Supabase (Authentication → Attack Protection → CAPTCHA). المفتاح هنا عام (Site Key)، والسري في Supabase فقط.
// لا يظهر للزائر شيء عادةً؛ يظهر مربع التحقق أسفل الشاشة فقط إذا اشتبه Cloudflare في الزيارة.
const AQ_TURNSTILE_SITEKEY = '0x4AAAAAAGku__FhJb0SRwEt';
let _aqTsLoad = null;
function aqLoadTurnstile() {
  if (window.turnstile) return Promise.resolve();
  if (!_aqTsLoad) _aqTsLoad = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => { _aqTsLoad = null; reject(new Error('turnstile_load')); };
    document.head.appendChild(s);
  });
  return _aqTsLoad;
}
window.aqCaptchaToken = async function () {
  if (!/(^|\.)anaaqar\.com$/.test(location.hostname)) return undefined; // التجربة المحلية لا تستعمل Turnstile
  try { await aqLoadTurnstile(); } catch (e) { return undefined; }
  return new Promise((resolve) => {
    let box = document.getElementById('aqTsBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'aqTsBox';
      box.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:2147483647';
      document.body.appendChild(box);
    }
    let settled = false, wid = null;
    const done = (t) => { if (settled) return; settled = true; try { if (wid != null) window.turnstile.remove(wid); } catch (e) {} box.innerHTML = ''; resolve(t || undefined); };
    try {
      wid = window.turnstile.render(box, {
        sitekey: AQ_TURNSTILE_SITEKEY, appearance: 'interaction-only', language: 'ar', action: 'auth',
        callback: done, 'error-callback': () => done(), 'timeout-callback': () => done()
      });
    } catch (e) { done(); }
    setTimeout(() => done(), 90000);
  });
};
// ==================== 🩺 مراقبة أخطاء الصفحات ====================
// أي خطأ JavaScript في صفحات الموقع يُرسل مرة واحدة (بلا بيانات شخصية) إلى aq_log_client_error، ويظهر في لوحة التحكم ← «أخطاء الموقع».
(function aqErrorMonitor() {
  if (!/(^|\.)anaaqar\.com$/.test(location.hostname)) return;
  const seen = new Set(); let sent = 0;
  const IGNORE = /ResizeObserver loop|Script error\.?$|Non-Error promise rejection|AbortError|The user aborted|Load failed|NetworkError|Failed to fetch|cancelled|chrome-extension|moz-extension|safari-extension|__gCrWeb|webkit\.messageHandlers|Turnstile/i;
  const plat = () => { try { if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) return Capacitor.getPlatform(); } catch (e) {} return 'web'; };
  function report(msg, src, line) {
    msg = String(msg || '').slice(0, 400); src = String(src || '');
    if (!msg || IGNORE.test(msg) || IGNORE.test(src) || sent >= 5) return;
    if (src && !/anaaqar\.com|^\/|^$/.test(src) && !/supabase|jsdelivr/.test(src)) return; // أخطاء إضافات المتصفح والإعلانات الخارجية
    const key = msg + '|' + src + '|' + line; if (seen.has(key)) return; seen.add(key); sent++;
    try { supabaseClient.rpc('aq_log_client_error', { p_message: msg, p_source: src.replace(/^https:\/\/(www\.)?anaaqar\.com/, '').slice(0, 200) || null, p_line: Number(line) || null, p_page: location.pathname.slice(0, 200), p_platform: plat(), p_ua: (navigator.userAgent || '').slice(0, 200) }).then(() => {}, () => {}); } catch (e) {}
  }
  window.addEventListener('error', (e) => { if (e && e.message) report(e.message, e.filename, e.lineno); });
  window.addEventListener('unhandledrejection', (e) => { const r = e && e.reason; report(r && (r.message || r.toString && r.toString()), r && r.stack && (/(https?:\/\/[^\s)]+?):\d+/.exec(r.stack) || [])[1], null); });
})();

// تحميل Turnstile مبكرًا حين يبدأ الزائر كتابة بريده أو كلمة مروره، فلا ينتظر عند الضغط على «دخول»
try { document.addEventListener('focusin', (e) => { const t = e.target; if (t && t.matches && t.matches('input[type=password],input[type=email]') && /(^|\.)anaaqar\.com$/.test(location.hostname)) aqLoadTurnstile().catch(() => {}); }); } catch (e) {}
(function aqWrapAuthWithCaptcha() {
  const a = supabaseClient.auth;
  const wrap = (name, inject) => {
    if (typeof a[name] !== 'function') return;
    const orig = a[name].bind(a);
    a[name] = async function (...args) {
      const token = await window.aqCaptchaToken();
      if (token) inject(args, token);
      return orig(...args);
    };
  };
  const intoOptions = (args, token) => { args[0] = Object.assign({}, args[0]); args[0].options = Object.assign({}, args[0].options, { captchaToken: token }); };
  ['signUp', 'signInWithPassword', 'signInWithOtp', 'resend'].forEach((n) => wrap(n, intoOptions));
  wrap('resetPasswordForEmail', (args, token) => { args[1] = Object.assign({}, args[1], { captchaToken: token }); });
})();

// ==================== 🔒 بيانات الوسطاء: أعمدة عامة + بيانات تواصل عبر دوال محمية ====================
// أعمدة phone/email/mobile محجوبة عن القراءة المباشرة (supabase/lock_broker_contacts.sql)، فنقرأ الأعمدة
// العامة فقط، ثم نجلب بيانات التواصل عبر دالة تتحقق داخل قاعدة البيانات (مفعّل/موافق، أو مدير).
const AQ_BROKER_COLUMNS = {
  individual_brokers: ['id', 'dld_broker_number', 'name_ar', 'name_en', 'office_name', 'office_name_en', 'office_number',
    'office_rank', 'office_logo_url', 'photo_url', 'is_active', 'activated_at', 'country', 'card_rating',
    'license_issue_date', 'license_expiry_date', 'claimed_by', 'public_contact_consent', 'created_at'],
  brokers: ['id', 'name_ar', 'name_en', 'license', 'classification', 'website', 'manager', 'activities',
    'is_active', 'activated_at', 'logo_url', 'country', 'created_at']
};
const _aqColsCache = {};
async function aqBrokerColumns(table) {
  if (_aqColsCache[table]) return _aqColsCache[table];
  let cols = [...(AQ_BROKER_COLUMNS[table] || ['id'])];
  for (let i = 0; i < 12; i++) {
    const { error } = await supabaseClient.from(table).select(cols.join(',')).limit(1);
    if (!error) break;
    const m = /column\s+\S*?\.?"?([a-z_]+)"?\s+does not exist/i.exec(error.message || '');
    if (!m || !cols.includes(m[1])) break;
    cols = cols.filter(c => c !== m[1]);
  }
  _aqColsCache[table] = cols.join(',');
  return _aqColsCache[table];
}
async function aqAttachBrokerContacts(table, rows) {
  await aqIsSignedIn();
  const list = Array.isArray(rows) ? rows : (rows ? [rows] : []);
  const ids = list.map(r => r && r.id).filter(v => v != null);
  if (!ids.length) return rows;
  const fn = table === 'brokers' ? 'get_office_broker_contacts' : 'get_individual_broker_contacts';
  let contacts = null;
  const { data, error } = await supabaseClient.rpc(fn, { p_ids: ids });
  if (!error) contacts = data || [];
  else {
    // قبل تشغيل ملف القفل: الأعمدة ما زالت مقروءة مباشرة (والواجهة تطبّق نفس شرط الإظهار)
    const extra = table === 'brokers' ? 'id,phone,email' : 'id,phone,email,mobile';
    const res = await supabaseClient.from(table).select(extra).in('id', ids);
    contacts = res.error ? [] : (res.data || []);
  }
  const byId = new Map(contacts.map(c => [c.id, c]));
  list.forEach(r => { const c = byId.get(r.id); if (c) Object.assign(r, { phone: c.phone || null, email: c.email || null, mobile: c.mobile || null }); });
  return rows;
}

// ==================== 🛡️ حدّ الإرسال (supabase/rate_limits.sql) ====================
// قاعدة البيانات ترفض الطلبات الكثيرة المتتالية برسالة rate_limited؛ هنا نعرض للزائر رسالة مفهومة بدلها.
const AQ_RATE_LIMIT_MSG = 'وصلنا عدد كبير من الطلبات منك خلال وقت قصير. فريقنا سيتواصل معك قريبًا، ويمكنك المحاولة مجددًا بعد ساعة.';
function aqIsRateLimited(err) {
  return !!err && /rate_limited/i.test(String(err.message || err.details || err.hint || err));
}

// ==================== 🧪 العقارات التجريبية ====================
// يتحكم فيها مفتاح «الإعلانات التجريبية» في لوحة التحكم (aq_public_settings.demo_listings):
//   auto = تظهر حتى يصل عدد العقارات الحقيقية المعتمدة إلى 50 · hide = مخفية (يوم الإطلاق) · show = ظاهرة دائمًا
const AQ_DEMO_HIDE_AT = 50;
let _aqDemoModeP = null;
function aqDemoMode() {
  if (!_aqDemoModeP) _aqDemoModeP = (async () => {
    try {
      const { data, error } = await supabaseClient.from('aq_public_settings').select('value').eq('key', 'demo_listings').maybeSingle();
      if (!error && data && ['auto', 'hide', 'show'].includes(data.value)) return data.value;
    } catch (e) {}
    return 'auto';
  })();
  return _aqDemoModeP;
}
// هل تُعرض الإعلانات التجريبية، إذا كان عدد العقارات الحقيقية المعتمدة معروفًا مسبقًا
async function aqDemoVisibleFor(realCount) {
  const mode = await aqDemoMode();
  return mode === 'show' ? true : mode === 'hide' ? false : (realCount || 0) < AQ_DEMO_HIDE_AT;
}
async function aqDemoListingsVisible() {
  try {
    const cached = sessionStorage.getItem('aq_demo_visible');
    if (cached) { const c = JSON.parse(cached); if (Date.now() - c.t < 10 * 60 * 1000) return c.v; }
  } catch (e) {}
  let visible = true;
  const mode = await aqDemoMode();
  if (mode !== 'auto') visible = mode === 'show';
  else try {
    const { count, error } = await supabaseClient.from('properties')
      .select('id', { count: 'exact', head: true }).eq('status', 'approved');
    if (!error) visible = (count || 0) < AQ_DEMO_HIDE_AT;
  } catch (e) {}
  try { sessionStorage.setItem('aq_demo_visible', JSON.stringify({ v: visible, t: Date.now() })); } catch (e) {}
  return visible;
}

// ==================== 📊 قياس الزوار (Google Analytics 4) ====================
// ضعي هنا معرّف القياس من Google Analytics (يبدأ بـ G-) ليبدأ القياس في كل صفحات الموقع.
// يبقى فارغاً = لا يُحمَّل أي كود قياس. لا يُقاس الزوار في صفحات الإدارة admin/.
const ANAAQAR_GA4_ID = 'G-5B1K0BZWLY';
(function loadAnalytics() {
  if (!/^G-[A-Z0-9]+$/.test(ANAAQAR_GA4_ID)) return;
  if (location.pathname.indexOf('/admin/') !== -1) return;
  if (!/(^|\.)anaaqar\.com$/.test(location.hostname)) return; // لا قياس أثناء التجربة المحلية
  // كود القياس ثقيل (~180KB): يُحمَّل بعد اكتمال الصفحة وفراغ المتصفح حتى لا يبطئ ظهورها؛ الأحداث قبل ذلك تُحفظ في الطابور ولا تضيع
  const loadTag = function () {
    if (window.__aqGtag) return; window.__aqGtag = 1;
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ANAAQAR_GA4_ID;
    document.head.appendChild(s);
  };
  const later = function () { if (window.requestIdleCallback) requestIdleCallback(loadTag, { timeout: 4000 }); else setTimeout(loadTag, 2500); };
  if (document.readyState === 'complete') later(); else window.addEventListener('load', later, { once: true });
  window.dataLayer = window.dataLayer || [];
  window.gtag = function () { window.dataLayer.push(arguments); };
  // وضع الموافقة: لا تُحفظ ملفات تعريف الارتباط الخاصة بالإحصاءات إلا بعد موافقة الزائر، ولا إعلانات مخصّصة أبدًا
  let ok = null; try { ok = localStorage.getItem('aq_cookie_consent'); } catch (e) {}
  window.gtag('consent', 'default', { analytics_storage: ok === 'all' ? 'granted' : 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  window.gtag('js', new Date());
  window.gtag('config', ANAAQAR_GA4_ID);
})();

// ==================== 🍪 تفضيلات الخصوصية ====================
// لا تظهر أي نافذة تلقائيًا: الإحصاءات تعمل افتراضيًا بلا ملفات تعريف ارتباط (عدّ مجهول الهوية)،
// ومن أراد يفتح «تفضيلات الخصوصية» من أسفل الموقع أو من سياسة الخصوصية ويختار بنفسه.
(function aqCookieBanner() {
  if (location.pathname.indexOf('/admin/') !== -1) return;
  const show = () => {
    if (document.getElementById('aqCk')) return;
    const st = document.createElement('style');
    st.textContent = '#aqCk{position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom,0px));z-index:2147483647;max-width:520px;margin:0 auto;background:#fff;color:#0f172a;border:1px solid #e2e8f0;border-radius:18px;box-shadow:0 12px 40px rgba(2,8,23,.22);padding:14px 16px;font-family:Tajawal,sans-serif;direction:rtl}' +
      '#aqCk b{display:block;font-size:16px;font-weight:900;margin-bottom:4px}#aqCk p{margin:0 0 10px;font-size:13.5px;line-height:1.8;color:#475569;font-weight:600}#aqCk a{color:#0f766e;font-weight:800}' +
      '#aqCk .r{display:flex;gap:8px}#aqCk button{flex:1;border:0;border-radius:12px;padding:10px 12px;font:800 14px Tajawal,sans-serif;cursor:pointer}#aqCk .y{background:#00857a;color:#fff}#aqCk .n{background:#f1f5f9;color:#0f172a}' +
      '[data-theme="dark"] #aqCk{background:#0f172a;color:#e2e8f0;border-color:#2b3654}[data-theme="dark"] #aqCk p{color:#94a3b8}[data-theme="dark"] #aqCk .n{background:#1e293b;color:#e2e8f0}';
    document.head.appendChild(st);
    const d = document.createElement('div'); d.id = 'aqCk'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'ملفات تعريف الارتباط');
    d.innerHTML = '<b>تفضيلات الخصوصية</b><p>الموقع يعمل كاملًا في الحالتين. اسمح بالإحصاءات إن أردت مساعدتنا على تحسين الموقع، ولا نستخدم أي إعلانات مخصّصة. <a href="/privacy-policy.html#cookies">التفاصيل</a></p><div class="r"><button class="y" data-c="all">السماح بالإحصاءات</button><button class="n" data-c="essential">الضرورية فقط</button></div>';
    d.onclick = (e) => { const b = e.target.closest('[data-c]'); if (!b) return; try { localStorage.setItem('aq_cookie_consent', b.dataset.c); } catch (x) {}
      if (window.gtag) window.gtag('consent', 'update', { analytics_storage: b.dataset.c === 'all' ? 'granted' : 'denied' }); d.remove(); };
    document.body.appendChild(d);
  };
  window.aqPrivacyPrefs = show;
})();

// ==================== ✅ الموافقة عند إنشاء الحساب ====================
// خانة واحدة في كل نماذج التسجيل: الشروط وسياسة الخصوصية وشروط الإعلانات، بما فيها ملفات الإحصاءات.
// بعد الموافقة تُفعَّل الإحصاءات لهذا المستخدم، ويستطيع تغييرها لاحقًا من «تفضيلات الخصوصية».
window.aqConsentBox = function (id) {
  id = id || 'aqTerms';
  return '<label for="' + id + '" style="display:flex;gap:8px;align-items:flex-start;margin:4px 0 10px;font-size:13px;line-height:1.8;font-weight:600;cursor:pointer;text-align:start">' +
    '<input type="checkbox" id="' + id + '" style="margin-top:5px;width:17px;height:17px;flex:0 0 auto;accent-color:#00857a">' +
    '<span>أوافق على <a href="/terms-of-service.html" target="_blank" style="color:#0f766e;font-weight:800">الشروط والأحكام</a> و<a href="/privacy-policy.html" target="_blank" style="color:#0f766e;font-weight:800">سياسة الخصوصية</a> و<a href="/ad-rules.html" target="_blank" style="color:#0f766e;font-weight:800">شروط الإعلانات</a>، بما فيها استخدام ملفات تعريف الارتباط للإحصاءات وتحسين الموقع.</span></label>';
};
window.aqConsentOk = function (id) { const el = document.getElementById(id || 'aqTerms'); return !el || el.checked; };
window.aqConsentAccepted = function () {
  try { localStorage.setItem('aq_cookie_consent', 'all'); localStorage.setItem('aq_terms_accepted_at', new Date().toISOString()); } catch (e) {}
  if (window.gtag) window.gtag('consent', 'update', { analytics_storage: 'granted' });
  return { terms_accepted_at: new Date().toISOString(), terms_version: '2026-11' };
};

// ==================== 💬 رقم واتساب دولي ====================
// 00 أو + تبقى كما هي، والجوال المصري 01xxxxxxxxx ← 20، والجوال الخليجي 05xxxxxxxx ← 971 (أو 966 للسعودية)، وأي رقم محلي آخر يبدأ بـ 0 ← 971.
window.aqWaNumber = function (p, cc) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) return d.slice(2);
  if (/^01[0125]\d{8}$/.test(d)) return '20' + d.slice(1);
  if (/^05\d{8}$/.test(d)) return (cc === 'SA' ? '966' : '971') + d.slice(1);
  if (d.startsWith('0')) return '971' + d.slice(1);
  if (/^5\d{8}$/.test(d)) return (cc === 'SA' ? '966' : '971') + d;   // جوال خليجي بلا الصفر
  if (/^1[0125]\d{8}$/.test(d)) return '20' + d;                     // جوال مصري بلا الصفر
  return d;
};

// ==================== 🆕 بيانات التسجيل لتنبيه الإدارة ====================
// تُرسل مع إنشاء الحساب فقط (options.data.signup) ويقرؤها trigger قاعدة البيانات (supabase/new_user_alerts.sql).
// الدولة تُعرف من شبكة الاتصال عبر Cloudflare (/cdn-cgi/trace)؛ لا يُرسل عنوان IP ولا الموقع الدقيق.
window.aqSignupMeta = async function (method) {
  const m = { method: method || 'password' };
  try { m.tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  let plat = 'web';
  try {
    if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) plat = (Capacitor.getPlatform && Capacitor.getPlatform()) || 'app';
    else if (sessionStorage.getItem('aq_in_app') === '1' || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) plat = 'pwa';
  } catch (e) {}
  m.platform = ['web', 'pwa', 'android', 'ios'].includes(plat) ? plat : 'app';
  const ua = navigator.userAgent || '';
  m.os = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iOS' : /Windows/i.test(ua) ? 'Windows' : /Mac OS X|Macintosh/i.test(ua) ? 'macOS' : /CrOS/i.test(ua) ? 'ChromeOS' : /Linux/i.test(ua) ? 'Linux' : '';
  m.device = /iPad|Tablet/i.test(ua) || (/Android/i.test(ua) && !/Mobi/i.test(ua)) ? 'tablet' : /Mobi|iPhone|iPod/i.test(ua) ? 'mobile' : 'desktop';
  m.lang = (navigator.language || '').slice(0, 10);
  m.page = (location.pathname || '/').slice(0, 120);
  try { m.vid = localStorage.getItem('aq_vid') || ''; } catch (e) {}
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 1500);
    const txt = await fetch('/cdn-cgi/trace', { signal: ctl.signal, cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''));
    clearTimeout(t);
    const c = (/^loc=([A-Z]{2})$/m.exec(txt) || [])[1];
    if (c && c !== 'XX' && c !== 'T1') m.country = c;
  } catch (e) {}
  return m;
};

// ==================== 📲 Service Worker: تسجيل + تحديث تلقائي ====================
// هذا الملف يُحمَّل في كل صفحة بالموقع (خلافاً لتسجيل sw.js السابق الذي كان
// فقط داخل index.html) - كانت أي صفحة أخرى غير index.html، بمافيها صفحات
// الإدارة admin/*.html، تُفتح مباشرة بدون المرور بـ index.html أولاً تبقى
// بدون أي منطق تحديث إطلاقاً، فتستمر بعرض نسخة كاش قديمة للأبد حتى لو
// صدر تحديث جديد على الموقع. المسار '/sw.js' (لا '/.sw.js') مطلق من جذر
// الموقع عمداً حتى يعمل بشكل صحيح من الصفحات الفرعية مثل admin/ أيضاً.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .catch((err) => console.warn('⚠️ تعذر تسجيل Service Worker:', err));
  });

  let reloadedAfterSwUpdate = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloadedAfterSwUpdate) return;
    reloadedAfterSwUpdate = true;
    window.location.reload();
  });
}

// 👤 يرجع بيانات المستخدم المسجّل دخوله حالياً (أو null إن لم يكن مسجلاً)
async function getCurrentAnaAqarUser() {
  const { data } = await supabaseClient.auth.getUser();
  return data && data.user ? data.user : null;
}

// 📇 يرجع صف الوسيط (profiles) الخاص بالمستخدم الحالي
async function getCurrentAnaAqarProfile() {
  const user = await getCurrentAnaAqarUser();
  if (!user) return null;
  const { data, error } = await supabaseClient
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
  if (error) return null;
  return data;
}

async function anaaqarSignOut() {
  await supabaseClient.auth.signOut();
  // يُقرأ في index.html بعد التوجيه لعرض إشعار عصري بدل alert() (الصفحة نفسها هي وجهة إعادة التوجيه دائماً)
  sessionStorage.setItem('anaaqar_just_signed_out', '1');
  window.location.href = '/index.html';
}

// 🔄 يحوّل صف عقار قادم من Supabase لنفس شكل بيانات properties.json المستخدم بكل الموقع
function mapSupabasePropertyToAnaAqar(row) {
  const p = row.profiles || {};
  const images = row.image_urls && row.image_urls.length > 0 ? row.image_urls : [];
  return {
    id: 'sb-' + row.id,
    title: row.title,
    priceAED: row.price_aed,
    dealType: row.deal_type,
    isGolden: row.is_golden,
    roiPercent: row.roi_percent,
    // البنايات الكاملة والعقارات التجارية والأراضي لا غرف نوم لها (لا تظهر «استوديو»)
    bedrooms: ['building', 'land', 'office', 'shop', 'warehouse', 'showroom'].includes(row.unit_type) ? null : row.bedrooms,
    bathrooms: row.bathrooms,
    area_m2: row.area_m2,
    propertyType: row.property_type,
    city: row.city,
    commission: row.commission,
    image: images[0] || 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=800',
    imagesList: images,
    totalImagesCount: images.length,
    description: row.description,
    // «وسيط موثّق»: رخصة المعلن مطابقة لسجل دائرة الأراضي والأملاك وسارية (check_license_at — supabase/dld_registry.sql)،
    // أو مكتب مطابق لسجل الدائرة برقم ORN (supabase/agency_dld_verify.sql). كتابة رقم الرخصة وحده لا تكفي.
    isVerified: !!row.check_license_at || !!(row.listing_agencies && row.listing_agencies.dld_orn),
    permitNumber: row.permit_number || null,
    permitQrUrl: /^https:\/\//.test(row.permit_qr_url || '') ? row.permit_qr_url : null,
    completionStatus: row.completion_status || null,
    noCommission: row.no_commission === true,
    hasOffer: row.has_offer === true,
    offerText: row.offer_text || null,
    brokerRole: row.broker_role || null,
    lat: row.lat ?? null,
    unitType: row.unit_type || null,
    furnishing: row.furnishing || null,
    isLuxury: row.is_luxury === true,
    seaAccess: row.sea_access || null,
    amenities: Array.isArray(row.amenities) ? row.amenities : [],
    nearby: Array.isArray(row.nearby) ? row.nearby : [],
    lng: row.lng ?? null,
    area: row.area || null,
    developerName: row.developer_name || null,
    tourUrl: row.tour_url || null,
    has3DTour: !!row.tour_url,
    floorPlans: Array.isArray(row.floor_plan_urls) ? row.floor_plan_urls : [],
    rawId: row.id,
    rentPeriod: row.rent_period || null,
    cheques: row.cheques || null,
    serviceChargePsf: row.service_charge_psf || null,
    parkingFee: row.parking_fee || null,
    chillerIncluded: row.chiller_included === true,
    stayCategory: row.stay_category || null,
    nightlyPrice: row.nightly_price ?? null,
    cleaningFee: Number(row.cleaning_fee) || 0,
    tourismFee: Number(row.tourism_fee) || 0,
    vatPct: Number(row.vat_pct) || 0,
    minNights: row.min_nights || 1,
    maxGuests: row.max_guests ?? null,
    beds: row.beds ?? null,
    weeklyDiscount: Number(row.weekly_discount) || 0,
    monthlyDiscount: Number(row.monthly_discount) || 0,
    instantBook: row.instant_book === true,
    cancellationPolicy: row.cancellation_policy || 'moderate',
    houseRules: row.house_rules || '',
    checkInTime: row.check_in_time || '15:00',
    checkOutTime: row.check_out_time || '11:00',
    accessibility: Array.isArray(row.accessibility) ? row.accessibility : [],
    holidayPermit: row.holiday_permit || null,
    createdAt: row.created_at || null,
    // مستويات التحقق من الإعلان وتاريخ كل فحص (supabase/trust_market.sql)
    checks: {
      license: row.check_license_at || (row.license_number ? (row.reviewed_at || row.created_at) : null),
      ownership: row.check_ownership_at || null,
      mandate: row.check_mandate_at || null,
      available: row.available_at || null
    },
    // إعلان مكتب لم يستلم صفحته بعد: المكتب هو المعلن، ولا تُعرض بيانات الحساب الذي أدخل الإعلان
    broker: row.agency_id ? {
      brokerId: null,
      agencyId: row.agency_id,
      agencySlug: (row.listing_agencies && row.listing_agencies.slug) || null,
      name: (row.listing_agencies && row.listing_agencies.name) || 'مكتب وساطة عقارية',
      agency: 'مكتب وساطة عقارية مرخّص',
      phone: null,
      whatsapp: null,
      avatar: '/icons/avatar.svg'
    } : {
      brokerId: row.broker_id,
      name: p.full_name || 'وسيط AnaAqar',
      agency: p.agency || 'AnaAqar',
      phone: p.phone || null,
      whatsapp: p.whatsapp || p.phone || null,
      avatar: p.avatar_url || '/icons/avatar.svg'
    },
    featured: false
  };
}

// 🔒 أرقام المعلنين للأعضاء المسجّلين فقط (supabase/contacts_members_only.sql)
let _aqSignedIn = null;
async function aqIsSignedIn() {
  if (_aqSignedIn !== null) return _aqSignedIn;
  try { const { data } = await supabaseClient.auth.getSession(); _aqSignedIn = !!(data && data.session); } catch (e) { _aqSignedIn = false; }
  window.__aqAnon = !_aqSignedIn;
  return _aqSignedIn;
}
try { supabaseClient.auth.onAuthStateChange((ev, session) => {
  _aqSignedIn = !!session;
  // رابط استعادة كلمة المرور إن فتح صفحة أخرى غير صفحة الاستعادة: ننقله إليها لعرض نموذج كلمة المرور الجديدة
  if (ev === 'PASSWORD_RECOVERY' && !/reset-password\.html$/.test(location.pathname)) location.replace('/reset-password.html?type=recovery');
}); } catch (e) {}
async function aqProfileCols() { return (await aqIsSignedIn()) ? 'full_name, agency, phone, whatsapp, avatar_url' : 'full_name, agency, avatar_url'; }
function aqMarkLocked(list) { if (_aqSignedIn === false) list.forEach((p) => { if (p && p.broker) p.broker.locked = true; }); return list; }
// زر «سجّل لإظهار الرقم»: يفتح التسجيل في الرئيسية ثم يعيد الزائر لنفس الصفحة
window.aqUnlockContactHTML = function (label) {
  return '<a href="/index.html#join" onclick="try{sessionStorage.setItem(\'aq_after_login\', location.href)}catch(e){}" class="aq-unlock" style="display:flex;align-items:center;justify-content:center;gap:8px;background:#0f766e;color:#fff;border-radius:12px;padding:11px 14px;font-weight:800;font-size:14.5px;text-decoration:none;width:100%;box-sizing:border-box"><i class="fas fa-lock"></i> ' + (label || 'سجّل الدخول لإظهار رقم المعلن') + '</a>';
};
window.aqIsSignedIn = aqIsSignedIn;

// 🔒 أرقام شركات الخدمات والدليل متعدد الدول (supabase/reveal_contacts.sql):
// الزائر يرى زر التسجيل، والعضو يضغط «إظهار الرقم» فيُجلب رقم هذه الجهة وحدها.
// كل صفحة تعرّف window.aqRevealRender(kind, contact, row) لترسم أزرار الاتصال بتنسيقها.
const _aqRevealCache = {};
window.aqRevealContact = async function (kind, id) {
  const key = kind + ':' + id;
  if (_aqRevealCache[key]) return _aqRevealCache[key];
  let res;
  if (kind === 'agency') {
    // المعرّف: «رقم المكتب__رقم الإعلان» حتى يُعاد رقم الوسيط صاحب الإعلان نفسه
    const [agency, prop] = String(id).split('__');
    res = await supabaseClient.rpc('get_agency_contact', { p_agency: agency, p_property: prop || null });
  } else {
    const fn = kind === 'service' ? 'get_service_provider_contacts' : 'get_directory_broker_contacts';
    res = await supabaseClient.rpc(fn, { p_ids: [kind === 'service' ? Number(id) : String(id)] });
  }
  const { data, error } = res;
  if (error) throw error;
  return (_aqRevealCache[key] = (data && data[0]) || {});
};
// يجلب بيانات تواصل عدة جهات دفعة واحدة — للمديرين في لوحة الإدارة فقط (قاعدة البيانات ترفض غيرهم)
window.aqAdminAttachContacts = async function (kind, rows) {
  const ids = (rows || []).map(r => r && r.id).filter(v => v != null);
  if (!ids.length) return rows;
  const fn = kind === 'service' ? 'get_service_provider_contacts' : 'get_directory_broker_contacts';
  const { data, error } = await supabaseClient.rpc(fn, { p_ids: ids });
  if (error) return rows;
  const byId = new Map((data || []).map(c => [String(c.id), c]));
  rows.forEach(r => { const c = byId.get(String(r.id)); if (c) Object.assign(r, { phone: c.phone || null, whatsapp: c.whatsapp || null, email: c.email || null }); });
  return rows;
};
// زر الإظهار: للزائر زر تسجيل الدخول، وللعضو زر «إظهار الرقم» (لا يظهر شيء إن لم يكن للجهة رقم)
window.aqRevealButtonHTML = function (kind, row, cls) {
  if (!row || !row.has_contact) return '';
  if (_aqSignedIn === false) return window.aqUnlockContactHTML('سجّل الدخول لإظهار الرقم');
  return '<button type="button" class="aq-reveal ' + (cls || '') + '" data-aq-reveal="' + kind + '" data-aq-id="' + String(row.id).replace(/[^\w-]/g, '') + '"><i class="fas fa-phone"></i> إظهار الرقم</button>';
};
document.addEventListener('click', async (e) => {
  const b = e.target.closest && e.target.closest('[data-aq-reveal]');
  if (!b || b.disabled) return;
  e.preventDefault(); e.stopPropagation();
  const kind = b.dataset.aqReveal, id = b.dataset.aqId;
  if (!(await aqIsSignedIn())) { try { sessionStorage.setItem('aq_after_login', location.href); } catch (er) {} location.href = '/index.html#join'; return; }
  const old = b.innerHTML; b.disabled = true; b.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
  try {
    const c = await window.aqRevealContact(kind, id);
    const html = typeof window.aqRevealRender === 'function' ? window.aqRevealRender(kind, c, b) : '';
    if (html) { const box = document.createElement('span'); box.className = 'aq-revealed'; box.style.display = 'contents'; box.innerHTML = html; b.replaceWith(box); }
    else { b.innerHTML = 'لا يوجد رقم مسجّل'; }
  } catch (err) {
    b.disabled = false; b.innerHTML = old;
    alert(aqIsRateLimited(err) ? 'وصلت إلى الحد المسموح لإظهار الأرقام في هذا الوقت. حاول مجددًا بعد ساعة.' : 'تعذّر إظهار الرقم الآن. حاول مجددًا بعد قليل.');
  }
}, true);

// 🆕 الإعلان «جديد» خلال 14 يومًا من نشره (تظهر عليه الشارة ويتقدّم في الترتيب)
const AQ_NEW_DAYS = 14;
function aqIsNew(p) {
  const t = p && p.createdAt ? Date.parse(p.createdAt) : NaN;
  return !isNaN(t) && Date.now() - t < AQ_NEW_DAYS * 864e5;
}

// 📡 يجلب عقارات الوسطاء الحقيقيين المعتمدة فقط (status = approved) من Supabase
async function fetchApprovedSupabaseProperties() {
  try {
    // الخادم يعيد 200 صف كحد أقصى في كل طلب، فنقرأ على دفعات حتى نهاية النتائج
    const cols = '*, profiles(' + (await aqProfileCols()) + '), listing_agencies(id,slug,name,dld_orn)';
    let data = [], error = null;
    for (let off = 0; off < 20000;) {
      const r = await supabaseClient.from('properties').select(cols).eq('status', 'approved')
        .order('created_at', { ascending: false }).order('id').range(off, off + 999);
      if (r.error) { error = r.error; break; }
      const part = r.data || []; data = data.concat(part);
      if (!part.length) break; off += part.length;
    }
    if (error && !data.length) return [];
    // الإقامات القصيرة (السعر بالليلة) لها صفحتها stays.html ولا تختلط بأسعار البيع والإيجار السنوي
    return aqMarkLocked(data.map(mapSupabasePropertyToAnaAqar)).filter((p) => p.rentPeriod !== 'daily');
  } catch (e) {
    return [];
  }
}

// 🏖️ الإقامات القصيرة والإيجار اليومي المعتمدة
async function fetchApprovedStays() {
  try {
    const { data, error } = await supabaseClient
      .from('properties')
      .select('*, profiles(' + (await aqProfileCols()) + '), listing_agencies(id,slug,name,dld_orn)')
      .eq('status', 'approved').eq('rent_period', 'daily').limit(500);
    if (error || !data) return [];
    return aqMarkLocked(data.map(mapSupabasePropertyToAnaAqar));
  } catch (e) {
    return [];
  }
}

// 🔎 يجلب عقار واحد محدد من Supabase عبر رقمه (لدعم روابط المشاركة المباشرة لعقارات الوسطاء الحقيقيين)
async function fetchOneApprovedSupabaseProperty(rawId) {
  try {
    const { data, error } = await supabaseClient
      .from('properties')
      .select('*, profiles(' + (await aqProfileCols()) + '), listing_agencies(id,slug,name,dld_orn)')
      .eq('id', rawId)
      .eq('status', 'approved')
      .single();
    if (error || !data) return null;
    return aqMarkLocked([mapSupabasePropertyToAnaAqar(data)])[0];
  } catch (e) {
    return null;
  }
}

// ==================== 📍 عقارات قريبة مني (PostGIS) ====================
// يعمل فقط على عقارات الوسطاء الحقيقيين اللي أدخلوا إحداثيات (lat/lng) - العقارات
// التجريبية الثابتة من properties.json ما تظهر هنا لعدم وجود إحداثيات لها.
async function fetchNearbyProperties(lat, lng, radiusKm = 15) {
  try {
    const { data, error } = await supabaseClient.rpc('nearby_properties', {
      search_lat: lat, search_lng: lng, radius_km: radiusKm
    });
    if (error || !data) return [];
    return data.map(mapSupabasePropertyToAnaAqar);
  } catch (e) {
    return [];
  }
}

// ==================== ❤️ المفضلة: مزامنة Supabase للمستخدمين المسجّلين دخولهم ====================
// غير المسجّلين دخولهم يستمرون يستخدمون localStorage وحده (anaaqar_favorites) كالسابق.

async function fetchSupabaseFavoriteIds() {
  const user = await getCurrentAnaAqarUser();
  if (!user) return null; // null = غير مسجل دخول، الصفحة ترجع لـ localStorage
  const { data, error } = await supabaseClient.from('favorites').select('property_id').eq('user_id', user.id);
  if (error || !data) return [];
  return data.map(r => r.property_id);
}

async function addSupabaseFavorite(propertyId) {
  const user = await getCurrentAnaAqarUser();
  if (!user) return false;
  const { error } = await supabaseClient.from('favorites').insert({ user_id: user.id, property_id: propertyId.toString() });
  return !error;
}

async function removeSupabaseFavorite(propertyId) {
  const user = await getCurrentAnaAqarUser();
  if (!user) return false;
  const { error } = await supabaseClient.from('favorites').delete().eq('user_id', user.id).eq('property_id', propertyId.toString());
  return !error;
}

// ==================== ⭐ تقييمات العقارات ====================

async function fetchPropertyReviews(propertyId) {
  const { data, error } = await supabaseClient
    .from('property_reviews')
    .select('*, profiles(full_name)')
    .eq('property_id', propertyId.toString())
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data;
}

async function submitPropertyReview(propertyId, rating, comment) {
  const user = await getCurrentAnaAqarUser();
  if (!user) return { error: 'not_logged_in' };
  const { error } = await supabaseClient.from('property_reviews').upsert({
    user_id: user.id,
    property_id: propertyId.toString(),
    rating,
    comment: (comment || '').trim() || null
  }, { onConflict: 'user_id,property_id' });
  return { error: error ? error.message : null };
}

// ==================== 🔔 تنبيهات الأسعار ====================

async function createPriceAlert(propertyId, targetPrice, currentPrice) {
  const user = await getCurrentAnaAqarUser();
  if (!user) return { error: 'not_logged_in' };
  const { error } = await supabaseClient.from('price_alerts').upsert({
    user_id: user.id,
    property_id: propertyId.toString(),
    target_price: targetPrice,
    price_at_creation: currentPrice || null,
    notified: false
  }, { onConflict: 'user_id,property_id' });
  return { error: error ? error.message : null };
}

async function fetchMyPriceAlerts() {
  const user = await getCurrentAnaAqarUser();
  if (!user) return [];
  const { data, error } = await supabaseClient.from('price_alerts').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  return (error || !data) ? [] : data;
}

async function deletePriceAlert(propertyId) {
  const user = await getCurrentAnaAqarUser();
  if (!user) return false;
  const { error } = await supabaseClient.from('price_alerts').delete().eq('user_id', user.id).eq('property_id', propertyId.toString());
  return !error;
}
