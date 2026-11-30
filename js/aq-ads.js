/* شريط الإعلانات في «أنا عقار» + «شاهدته مؤخرًا» + «عمليات بحثك الأخيرة».
   الإعلانات تُدار من لوحة الإدارة (جدول ads)، وإن قلّت عن 10 تُكمَّل بإعلانات أنا عقار الداخلية.
   الاستعمال: <div data-aq-ads="home" data-title="الجديد على أنا عقار"></div> */
(function () {
  'use strict';
  if (window.AQAds) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LS = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var sb = function () { return (typeof supabaseClient !== 'undefined') ? supabaseClient : null; };

  // إعلانات أنا عقار الداخلية، مجمّعة حسب موضوع الصفحة: كل شريط يعرض ما له علاقة بصفحته
  var A = {
    valuation: { t: 'كم يساوي عقارك؟', s: 'تقدير سعر عقارك من أسعار المنطقة الفعلية', b: 'عقارات', i: 'fa-chart-line', g: ['#ef4444', '#f97316'], u: 'valuation.html' },
    stays: { t: 'الإقامات القصيرة: يومي وشهري', s: 'شقق وفلل باليوم أو بالشهر مع السعر الكامل', b: 'جديد', i: 'fa-umbrella-beach', g: ['#0ea5e9', '#6366f1'], u: 'stays.html' },
    staysMonthly: { t: 'سكن شهري مفروش', s: 'إقامة شهرية قصيرة بدون عقد سنوي', b: 'جديد', i: 'fa-calendar-days', g: ['#7c3aed', '#6366f1'], u: 'stays.html?period=monthly' },
    hostUnit: { t: 'أجّر وحدتك إقامات قصيرة', s: 'استقبل حجوزات يومية وشهرية وتابعها من بوابتك', b: 'للمضيفين', i: 'fa-key', g: ['#0d9488', '#0891b2'], u: 'add-property.html?stay=1' },
    motors: { t: 'موتورات', s: 'سيارات ودراجات نارية ويخوت: بيع وإيجار وصيانة', b: 'جديد', i: 'fa-car-side', g: ['#1e293b', '#475569'], u: 'cars.html' },
    carRent: { t: 'استأجر سيارة', s: 'باليوم أو الأسبوع أو الشهر، مع التوصيل', b: 'موتورات', i: 'fa-key', g: ['#0369a1', '#0ea5e9'], u: 'cars.html?kind=car&deal=rent' },
    carSell: { t: 'بِع سيارتك', s: 'أعلن عن سيارتك وتواصل مع المشترين مباشرة', b: 'موتورات', i: 'fa-tag', g: ['#e11d48', '#f97316'], u: 'add-car.html?kind=car' },
    parts: { t: 'قطع غيار', s: 'جديدة ومستعملة وأصلية من المحلات والأفراد', b: 'موتورات', i: 'fa-gears', g: ['#c2410c', '#f59e0b'], u: 'cars.html?deal=parts' },
    service: { t: 'صيانة وورش', s: 'ميكانيكا، كهرباء، سمكرة، فحص قبل الشراء', b: 'موتورات', i: 'fa-screwdriver-wrench', g: ['#6d28d9', '#a855f7'], u: 'cars.html?deal=service' },
    inspection: { t: 'افحص قبل أن تشتري', s: 'ورش فحص السيارات المستعملة قبل الشراء', b: 'موتورات', i: 'fa-magnifying-glass', g: ['#334155', '#64748b'], u: 'cars.html?kind=car&deal=service&sub=inspection' },
    moto: { t: 'الدراجات النارية', s: 'رياضية وكروزر ودبابات للبيع والإيجار', b: 'موتورات', i: 'fa-motorcycle', g: ['#b91c1c', '#ef4444'], u: 'cars.html?kind=moto' },
    yachts: { t: 'رحلات اليخوت', s: 'استأجر يختًا بالساعة مع كابتن وطاقم', b: 'موتورات', i: 'fa-ship', g: ['#0369a1', '#22d3ee'], u: 'cars.html?kind=yacht&deal=rent' },
    yachtSale: { t: 'يخوت وقوارب للبيع', s: 'يخوت بمحرك وشراعية وقوارب صيد', b: 'موتورات', i: 'fa-anchor', g: ['#0c4a6e', '#0284c7'], u: 'cars.html?kind=yacht&deal=sale' },
    listProp: { t: 'جاهز لعرض عقارك؟', s: 'أعلن عن عقارك ووصِّله للمشترين والمستأجرين', b: 'عقارات', i: 'fa-house-circle-check', g: ['#00857a', '#006e64'], u: 'add-property.html' },
    offPlan: { t: 'مشاريع جديدة على الخارطة', s: 'إطلاقات المطوّرين بخطط سداد مرنة', b: 'مشاريع', i: 'fa-rocket', g: ['#7c3aed', '#c026d3'], u: 'listings.html?cat=off_plan' },
    golden: { t: 'عقارات الإقامة الذهبية', s: 'عقارات بقيمة تؤهّل للإقامة الذهبية', b: 'استثمار', i: 'fa-passport', g: ['#b45309', '#d4af37'], u: 'listings.html?cat=golden' },
    calc: { t: 'حاسبة التمويل العقاري', s: 'احسب القسط الشهري والدفعة الأولى', b: 'تمويل', i: 'fa-calculator', g: ['#15803d', '#22c55e'], u: 'calculator.html' },
    request: { t: 'اطلب عقارك والوسطاء يتواصلون', s: 'اكتب ما تريد ونرسله للوسطاء المناسبين', b: 'خدمة', i: 'fa-paper-plane', g: ['#0d9488', '#22c55e'], u: 'request.html' },
    noComm: { t: 'عقارات بدون عمولة', s: 'من المالك مباشرة أو بدون عمولة على المشتري', b: 'عقارات', i: 'fa-hand-holding-dollar', g: ['#0f766e', '#14b8a6'], u: 'listings.html?cat=no_commission' },
    offers: { t: 'عروض وخصومات', s: 'عقارات عليها عروض وخطط سداد خاصة', b: 'عروض', i: 'fa-tags', g: ['#be123c', '#fb7185'], u: 'listings.html?cat=offers' },
    map: { t: 'العقارات على الخريطة', s: 'ابحث في الحي الذي تريده مباشرة', b: 'عقارات', i: 'fa-map-location-dot', g: ['#1d4ed8', '#60a5fa'], u: 'map.html' },
    compare: { t: 'قارن بين العقارات', s: 'السعر والمساحة وسعر المتر جنبًا إلى جنب', b: 'أدوات', i: 'fa-code-compare', g: ['#475569', '#94a3b8'], u: 'compare.html' },
    brokers: { t: 'دليل الوسطاء والمكاتب', s: 'وسطاء مرخّصون في مدينتك', b: 'وسطاء', i: 'fa-user-tie', g: ['#00857a', '#0b5e63'], u: 'brokers-directory.html' },
    brokerage: { t: 'وسيط يبيع أو يؤجر عقارك', s: 'نرشّح لك وسيطًا مرخّصًا مناسبًا', b: 'خدمة', i: 'fa-handshake', g: ['#2563eb', '#0891b2'], u: 'sell-or-rent.html' },
    services: { t: 'خدمات بيتك في مكان واحد', s: 'صيانة، تنظيف، نقل أثاث، ديكور وغيرها', b: 'خدمات', i: 'fa-screwdriver-wrench', g: ['#db2777', '#f43f5e'], u: 'services-directory.html' },
    movers: { t: 'نقل الأثاث', s: 'شركات نقل موثوقة لبيتك الجديد', b: 'خدمات', i: 'fa-truck-moving', g: ['#a16207', '#f59e0b'], u: 'services-directory.html?cat=movers' },
    cleaning: { t: 'شركات التنظيف', s: 'تنظيف شامل قبل السكن أو بعد المغادرة', b: 'خدمات', i: 'fa-broom', g: ['#0891b2', '#22d3ee'], u: 'services-directory.html?cat=cleaning' },
    interior: { t: 'تصميم الديكور والتأثيث', s: 'صمّم بيتك الجديد مع مصممين محترفين', b: 'خدمات', i: 'fa-couch', g: ['#ea580c', '#fb923c'], u: 'services-directory.html?cat=interior' },
    maint: { t: 'الصيانة المنزلية', s: 'سباكة، كهرباء، تكييف، دهانات', b: 'خدمات', i: 'fa-wrench', g: ['#0369a1', '#38bdf8'], u: 'services-directory.html?cat=maintenance' },
    legal: { t: 'استشارات قانونية عقارية', s: 'عقود ونزاعات وتوثيق', b: 'خدمات', i: 'fa-scale-balanced', g: ['#475569', '#64748b'], u: 'services-directory.html?cat=legal' },
    residency: { t: 'الإقامة وتأسيس الشركات', s: 'إجراءات الإقامة والرخص التجارية', b: 'خدمات', i: 'fa-id-card', g: ['#9333ea', '#c084fc'], u: 'services-directory.html?cat=residency' },
    projects: { t: 'مشاريع المطوّرين', s: 'خطط السداد وأنواع الوحدات لكل مشروع', b: 'مشاريع', i: 'fa-city', g: ['#a16207', '#d4af37'], u: 'projects.html' },
    advertise: { t: 'أعلن معنا هنا', s: 'اعرض شركتك أو مشروعك أمام آلاف الزوار', b: 'إعلان', i: 'fa-bullhorn', g: ['#192038', '#0b5e63'], u: 'mailto:info@anaaqar.com?subject=' + encodeURIComponent('إعلان على أنا عقار') }
  };
  var POOLS = {
    home: ['stays', 'motors', 'valuation', 'offPlan', 'listProp', 'golden', 'request', 'services', 'yachts', 'advertise'],
    home2: ['offers', 'noComm', 'staysMonthly', 'carRent', 'calc', 'projects', 'map', 'brokerage', 'moto', 'advertise'],
    home3: ['movers', 'interior', 'cleaning', 'parts', 'service', 'compare', 'brokers', 'residency', 'hostUnit', 'advertise'],
    listings: ['valuation', 'calc', 'offPlan', 'golden', 'noComm', 'offers', 'request', 'map', 'compare', 'brokerage'],
    details: ['calc', 'valuation', 'compare', 'movers', 'interior', 'cleaning', 'legal', 'request', 'map', 'brokers'],
    stays: ['staysMonthly', 'hostUnit', 'carRent', 'yachts', 'cleaning', 'movers', 'moto', 'services', 'maint', 'advertise'],
    cars: ['carRent', 'carSell', 'parts', 'service', 'inspection', 'moto', 'yachts', 'yachtSale', 'stays', 'advertise'],
    services: ['maint', 'cleaning', 'movers', 'interior', 'legal', 'residency', 'service', 'hostUnit', 'brokers', 'advertise'],
    projects: ['offPlan', 'golden', 'calc', 'valuation', 'offers', 'request', 'interior', 'legal', 'residency', 'compare'],
    brokers: ['brokerage', 'request', 'valuation', 'listProp', 'offPlan', 'calc', 'legal', 'map', 'services', 'advertise']
  };
  var HOUSE = Object.keys(A).map(function (k) { return A[k]; });

  function css() {
    if (document.getElementById('aqads-css')) return;
    var st = document.createElement('style'); st.id = 'aqads-css';
    st.textContent = [
      '.aqad{margin:22px 0;font-family:Tajawal,Tahoma,sans-serif;direction:rtl}',
      '.aqad-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 10px}',
      '.aqad-h h2{margin:0;font-size:20px;font-weight:900;color:var(--ink,#0f172a)}',
      '.aqad-h .nav{display:flex;gap:6px}.aqad-h .nav button{width:34px;height:34px;border-radius:50%;border:1px solid var(--line,#e2e8f0);background:var(--card,#fff);color:var(--ink,#0f172a);cursor:pointer}',
      '@media(max-width:700px){.aqad-h .nav{display:none}}',
      '.aqad-row{display:flex;gap:12px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;padding:2px 2px 8px;-webkit-overflow-scrolling:touch}',
      '.aqad-row::-webkit-scrollbar{display:none}',
      '.aqad-c{flex:0 0 260px;scroll-snap-align:start;text-decoration:none;color:inherit;display:block;min-width:0}',
      '@media(max-width:520px){.aqad-c{flex-basis:72%}}',
      '.aqad-im{position:relative;height:150px;border-radius:16px;overflow:hidden;background:#0f172a center/cover no-repeat;display:grid;place-items:center;box-shadow:0 4px 14px rgba(15,23,42,.08)}',
      '.aqad-im i.big{font-size:58px;color:rgba(255,255,255,.95);filter:drop-shadow(0 6px 14px rgba(0,0,0,.25))}',
      '.aqad-im:before{content:"";position:absolute;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.10);left:-50px;bottom:-80px}',
      '.aqad-im:after{content:"";position:absolute;width:90px;height:90px;border-radius:50%;background:rgba(255,255,255,.12);right:-20px;top:-30px}',
      '.aqad-im.img:before,.aqad-im.img:after{display:none}',
      '.aqad-b{position:absolute;top:10px;right:10px;z-index:1;background:#fff;color:#0f172a;font-size:11.5px;font-weight:900;letter-spacing:.3px;padding:4px 10px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,.12)}',
      '.aqad-b.new{background:#e11d48;color:#fff}',
      '.aqad-sp{position:absolute;bottom:8px;left:10px;z-index:1;color:#fff;font-size:10.5px;font-weight:800;opacity:.85;background:rgba(0,0,0,.25);padding:1px 7px;border-radius:6px}',
      '.aqad-c b{display:block;margin-top:8px;font-size:16px;font-weight:900;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.aqad-c small{display:block;color:var(--muted,#64748b);font-size:13.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.aqad-dots{display:flex;justify-content:center;gap:5px;margin-top:2px}.aqad-dots i{width:6px;height:6px;border-radius:50%;background:var(--line,#cbd5e1)}.aqad-dots i.on{background:var(--teal,#00857a);width:16px;border-radius:4px}',
      // شعارات الشركاء
      '.aqad-logo{flex:0 0 200px;scroll-snap-align:start;text-decoration:none;color:inherit;text-align:center}',
      '.aqad-logo div{height:84px;border-radius:14px;background:#fff center/contain no-repeat;border:1px solid var(--line,#e2e8f0);display:grid;place-items:center;font-weight:900;font-size:20px;color:#192038}',
      '.aqad-logo span{display:block;margin-top:6px;font-weight:700;font-size:14px}',
      // بانر التوثيق
      '.aqbn{display:flex;align-items:center;gap:16px;padding:18px;border-radius:18px;background:linear-gradient(135deg,#eff6ff,#e6f7f5);border:1px solid #dbeafe;text-decoration:none;color:#0f172a;margin:22px 0;font-family:Tajawal,Tahoma,sans-serif;direction:rtl}',
      '[data-theme="dark"] .aqbn{background:linear-gradient(135deg,#13254a,#0f2e33);border-color:#24365e;color:#e2e8f0}',
      '.aqbn .ic{flex:0 0 auto;width:62px;height:62px;border-radius:50%;display:grid;place-items:center;background:#2563eb;color:#fff;font-size:28px;box-shadow:0 0 0 8px rgba(37,99,235,.12)}',
      '.aqbn b{display:block;font-size:19px;font-weight:900}.aqbn small{display:block;color:#64748b;font-size:14.5px;font-weight:600}',
      '.aqbn .go{margin-inline-start:auto;font-size:20px;color:#2563eb}',
      // البطاقات الأفقية العامة (شاهدته مؤخرًا، الأكثر طلبًا...)
      '.aqr-c{flex:0 0 220px;scroll-snap-align:start;background:var(--card,#fff);border:1px solid var(--line,#e2e8f0);border-radius:14px;overflow:hidden;text-decoration:none;color:inherit;display:block;min-width:0;box-shadow:0 3px 10px rgba(15,23,42,.05)}',
      '@media(max-width:520px){.aqr-c{flex-basis:60%}}',
      '.aqr-c .im{height:130px;background:#e2e8f0 center/cover no-repeat;position:relative}',
      '.aqr-c .im .tg{position:absolute;top:8px;right:8px;background:rgba(25,32,56,.85);color:#fff;font-size:11px;font-weight:900;padding:3px 8px;border-radius:999px}',
      '.aqr-c .tx{padding:9px 11px 11px}.aqr-c .pr{color:#e11d48;font-weight:900;font-size:17px}',
      '.aqr-c .t1{font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.aqr-c .t2{color:#475569;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.aqr-dark{background:#111827;border-radius:20px;padding:16px;color:#fff}.aqr-dark .aqad-h h2{color:#fff}.aqr-dark .aqr-c{background:#1f2937;border-color:#374151;color:#fff}.aqr-dark .aqr-c .pr{color:#fff}.aqr-dark .aqr-c .t2{color:#cbd5e1}',
      '.aqr-s{flex:0 0 auto;scroll-snap-align:start;display:flex;align-items:center;gap:10px;background:var(--card,#fff);border:1px solid var(--line,#e2e8f0);border-radius:14px;padding:10px 12px;text-decoration:none;color:inherit;max-width:300px}',
      '.aqr-s i{width:40px;height:40px;border-radius:10px;display:grid;place-items:center;background:#e6f7f5;color:#006e64}.aqr-s b{display:block;font-size:14.5px}.aqr-s small{color:var(--muted,#64748b);font-weight:700;font-size:12.5px}',
      '.aqr-bud{flex:0 0 auto;scroll-snap-align:start;padding:12px 18px;border-radius:14px;border:1.5px solid var(--line,#e2e8f0);background:var(--card,#fff);text-decoration:none;color:inherit;font-weight:900;font-size:15px}',
      '.aqr-bud small{display:block;color:var(--muted,#64748b);font-weight:700;font-size:12px}',
      // شريط التنقل السفلي في الجوال
      '.aqsh-btn{position:absolute;top:10px;left:10px;z-index:3;width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.95);color:#192038;font-size:15px;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.18)}',
      '.aqsh-fab{position:fixed;right:14px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:950;display:flex;align-items:center;gap:7px;border:0;border-radius:999px;padding:12px 18px;background:#192038;color:#fff;font:900 14px Tajawal,sans-serif;box-shadow:0 8px 22px rgba(15,23,42,.28);cursor:pointer}',
      '@media(max-width:768px){body.aq-has-bnav .aqsh-fab{bottom:calc(78px + env(safe-area-inset-bottom,0px))}}',
      '.aqg-btns{position:absolute;top:12px;left:12px;z-index:4;display:flex;gap:8px}',
      '.aqg-b{width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.95);color:#192038;font-size:18px;display:grid;place-items:center;cursor:pointer;box-shadow:0 3px 10px rgba(0,0,0,.2)}',
      '.aqg-b.on{color:#e11d48}',
      '.aqsh-btn.inl{position:static;box-shadow:none;border:1.5px solid var(--line,#e2e8f0);background:var(--card,#fff);color:var(--ink,#0f172a)}',
      '.aqsh-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px 6px;margin-bottom:14px}',
      '.aqsh-grid a{display:flex;flex-direction:column;align-items:center;gap:6px;text-decoration:none;color:var(--ink,#0f172a);font-weight:800;font-size:12.5px;text-align:center}',
      '.aqsh-grid a span{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:22px}',
      '.aqsh-link{display:flex;gap:8px;align-items:center;border:1.5px solid var(--line,#e2e8f0);border-radius:12px;padding:4px 4px 4px 4px}',
      '.aqsh-link input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink,#0f172a);font:inherit;font-size:13px;padding:8px;outline:0}',
      '.aqsh-link button,.aqsh-more{border:0;border-radius:10px;background:#192038;color:#fff;font:inherit;font-weight:900;padding:10px 14px;cursor:pointer;white-space:nowrap}',
      '.aqsh-more{width:100%;margin-top:10px;background:var(--bg,#f1f5f9);color:var(--ink,#0f172a)}',
      '.aqsh-album{width:100%;display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:10px 12px;border:1.5px solid #25d366;border-radius:14px;background:rgba(37,211,102,.08);color:var(--ink,#0f172a);font:inherit;text-align:start;cursor:pointer}',
      '.aqsh-album .th{display:flex;flex:0 0 auto}.aqsh-album .th i{width:38px;height:46px;border-radius:8px;background:#ddd center/cover;border:2px solid #fff;margin-inline-start:-14px;box-shadow:0 2px 6px rgba(0,0,0,.15)}.aqsh-album .th i:first-child{margin-inline-start:0}',
      '.aqsh-album .tx{flex:1;min-width:0}.aqsh-album b{display:block;font-size:15.5px;font-weight:900}.aqsh-album small{display:block;color:var(--muted,#64748b);font-weight:700;font-size:12.5px}.aqsh-album>.fas{color:#16a34a}.aqsh-album.busy{opacity:.7}',
      '.aqbnav{display:none}',
      'body.aq-has-bnav .mobile-bottom-app-bar{display:none!important}',
      '.aqs-body{overflow:auto;overflow-x:hidden;flex:1;min-height:0;margin:0 -18px;padding:0 18px}',
      '@media(max-width:768px){.aqbnav{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:900;background:var(--card,#fff);border-top:1px solid var(--line,#e2e8f0);padding:6px 4px calc(6px + env(safe-area-inset-bottom,0px));font-family:Tajawal,Tahoma,sans-serif;direction:rtl;box-shadow:0 -4px 16px rgba(15,23,42,.06)}',
      '.aqbnav a,.aqbnav button{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;border:0;background:none;color:var(--muted,#64748b);font:inherit;font-size:11.5px;font-weight:800;text-decoration:none;cursor:pointer;padding:2px 0;min-width:0}',
      '.aqbnav i{font-size:19px}.aqbnav .on{color:var(--teal,#00857a)}',
      '.aqbnav .add i{width:34px;height:34px;border-radius:50%;background:#e11d48;color:#fff;display:grid;place-items:center;font-size:17px;margin-top:-2px}',
      'body.aq-ov-open .aqbnav,body.aq-ov-open .aqe-fbtn,body.aq-ov-open .aqsh-fab{display:none!important}',
      'body.aq-has-bnav{padding-bottom:calc(68px + env(safe-area-inset-bottom,0px))}body.aq-has-bnav .aqe-fbtn{bottom:calc(78px + env(safe-area-inset-bottom,0px))!important}}',
      // النوافذ السفلية المشتركة
      '.aqs-ov{position:fixed;inset:0;z-index:2147483400;background:rgba(2,8,23,.5);display:flex;align-items:flex-end;justify-content:center;font-family:Tajawal,Tahoma,sans-serif;direction:rtl}',
      '@media(min-width:760px){.aqs-ov{align-items:center}}',
      '.aqs-sheet{background:var(--card,#fff);color:var(--ink,#0f172a);width:100%;max-width:560px;max-height:90vh;max-height:90dvh;display:flex;flex-direction:column;border-radius:22px 22px 0 0;padding:8px 18px calc(14px + env(safe-area-inset-bottom,0px));animation:aqsUp .22s ease-out;overflow:hidden}',
      '@media(min-width:760px){.aqs-sheet{border-radius:22px}}',
      '@keyframes aqsUp{from{transform:translateY(30px);opacity:0}to{transform:none;opacity:1}}',
      '.aqs-sheet:before{content:"";display:block;width:44px;height:5px;border-radius:3px;background:#cbd5e1;margin:2px auto 10px}',
      '.aqs-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.aqs-hd h3{margin:0;font-size:21px;font-weight:900}',
      '.aqs-x{width:38px;height:38px;border-radius:50%;border:0;background:#e2e8f0;color:#334155;font-size:17px;cursor:pointer;flex:0 0 auto}',
      '.aqs-opt{display:flex;align-items:center;gap:12px;padding:13px 4px;border-bottom:1px solid var(--line,#e2e8f0);text-decoration:none;color:inherit}',
      '.aqs-opt i{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:#e6f7f5;color:#006e64;font-size:19px;flex:0 0 auto}',
      '.aqs-opt b{display:block;font-size:16px}.aqs-opt small{color:var(--muted,#64748b);font-weight:600}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ---------------- جلب الإعلانات ----------------
  var cache = null;
  function fetchAds() {
    if (cache) return cache;
    cache = new Promise(function (res) {
      try { var c = JSON.parse(sessionStorage.getItem('aq_ads') || 'null'); if (c && Date.now() - c.t < 10 * 60 * 1000) return res(c.v); } catch (e) {}
      var c2 = sb(); if (!c2) return res([]);
      c2.from('ads').select('id,title,subtitle,badge,image_url,link_url,placement,style,sort').order('sort').limit(100).then(function (r) {
        var v = (r && !r.error && r.data) || [];
        try { sessionStorage.setItem('aq_ads', JSON.stringify({ t: Date.now(), v: v })); } catch (e) {}
        res(v);
      }, function () { res([]); });
    });
    return cache;
  }
  function forPlacement(all, placement, style) {
    var base = String(placement).replace(/\d+$/, '');
    return all.filter(function (a) {
      var pl = String(a.placement || 'all').split(',').map(function (s) { return s.trim(); });
      return (a.style || 'card') === style && (pl.indexOf('all') > -1 || pl.indexOf(base) > -1);
    });
  }
  function houseFor(placement, n) {
    var keys = POOLS[placement] || POOLS[String(placement).replace(/\d+$/, '')] || POOLS.home;
    var page = (location.pathname.split('/').pop() || 'index.html'), here = page + location.search;
    // لا نعلن عن الصفحة التي يقف عليها الزائر نفسها
    return keys.map(function (k) { return A[k]; }).filter(function (h) { return h && h.u !== here && h.u !== page; }).slice(0, n);
  }

  function cardHTML(a) {
    if (a._house) {
      return '<a class="aqad-c" href="' + esc(a.u) + '"><div class="aqad-im" style="background:linear-gradient(135deg,' + a.g[0] + ',' + a.g[1] + ')">' +
        '<span class="aqad-b' + (a.b === 'جديد' ? ' new' : '') + '">' + esc(a.b) + '</span><i class="fas ' + a.i + ' big"></i></div><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></a>';
    }
    var img = a.image_url ? ' img" style="background-image:url(\'' + esc(a.image_url) + '\')' : '" style="background:linear-gradient(135deg,#00857a,#192038)';
    return '<a class="aqad-c" href="' + esc(a.link_url || '#') + '" data-ad="' + a.id + '"' + (/^https?:/.test(a.link_url || '') ? ' target="_blank" rel="noopener sponsored"' : '') + '>' +
      '<div class="aqad-im' + img + '">' + (a.badge ? '<span class="aqad-b' + (a.badge === 'جديد' ? ' new' : '') + '">' + esc(a.badge) + '</span>' : '') + (a.image_url ? '' : '<i class="fas fa-bullhorn big"></i>') +
      '<span class="aqad-sp">إعلان</span></div><b>' + esc(a.title) + '</b><small>' + esc(a.subtitle || '') + '</small></a>';
  }

  function head(title, rowId) {
    return '<div class="aqad-h"><h2>' + esc(title) + '</h2><div class="nav"><button type="button" aria-label="السابق" data-sc="-1" data-r="' + rowId + '"><i class="fas fa-chevron-right"></i></button><button type="button" aria-label="التالي" data-sc="1" data-r="' + rowId + '"><i class="fas fa-chevron-left"></i></button></div></div>';
  }
  var uid = 0;
  function wire(el) {
    el.querySelectorAll('[data-sc]').forEach(function (b) {
      b.onclick = function () { var r = document.getElementById(b.dataset.r); if (r) r.scrollBy({ left: (+b.dataset.sc) * -(r.clientWidth * 0.8), behavior: 'smooth' }); };
    });
    el.querySelectorAll('[data-ad]').forEach(function (a) {
      a.addEventListener('click', function () { try { sb() && sb().rpc('ad_click', { p_id: +a.dataset.ad }); } catch (e) {} });
    });
    var row = el.querySelector('.aqad-row'), dots = el.querySelector('.aqad-dots');
    if (row && dots) {
      var n = row.children.length;
      dots.innerHTML = new Array(Math.min(n, 10)).fill('<i></i>').join('');
      var upd = function () {
        var w = row.children[0] ? row.children[0].getBoundingClientRect().width + 12 : 1;
        var k = Math.min(n - 1, Math.round(Math.abs(row.scrollLeft) / w));
        dots.querySelectorAll('i').forEach(function (d, j) { d.classList.toggle('on', j === k); });
      };
      row.addEventListener('scroll', upd, { passive: true }); upd();
      // تمرير تلقائي هادئ كل 5 ثوانٍ ما لم يلمسه الزائر
      var touched = false; ['touchstart', 'mousedown', 'wheel'].forEach(function (ev) { row.addEventListener(ev, function () { touched = true; }, { passive: true }); });
      var timer = setInterval(function () {
        if (!document.body.contains(row)) return clearInterval(timer);
        if (touched || document.hidden) return;
        var r = row.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
        var w = row.children[0].getBoundingClientRect().width + 12, end = Math.abs(row.scrollLeft) + row.clientWidth >= row.scrollWidth - 4;
        row.scrollTo({ left: end ? 0 : row.scrollLeft - w, behavior: 'smooth' });
      }, 5000);
    }
  }

  // شريط إعلانات (10 بطاقات)
  function strip(el, placement, title) {
    css();
    placement = placement || el.getAttribute('data-aq-ads') || 'all';
    title = title || el.getAttribute('data-title') || 'الجديد على أنا عقار';
    el.classList.add('aqad');
    var rowId = 'aqadr' + (++uid);
    var draw = function (paid) {
      var list = paid.slice(0, 10).concat(houseFor(placement, 10).map(function (h) { return Object.assign({ _house: true }, h); })).slice(0, 10);
      el.innerHTML = head(title, rowId) + '<div class="aqad-row" id="' + rowId + '">' + list.map(cardHTML).join('') + '</div><div class="aqad-dots"></div>';
      wire(el);
    };
    draw([]);
    fetchAds().then(function (all) { var paid = forPlacement(all, placement, 'card'); if (paid.length) draw(paid); });
  }
  // شركاء مميزون (شعارات) — تظهر فقط إن أضافت الإدارة إعلانات بنمط «شعار»
  function logos(el, title) {
    css();
    fetchAds().then(function (all) {
      var l = all.filter(function (a) { return a.style === 'logo'; });
      if (!l.length) { el.hidden = true; return; }
      var rowId = 'aqadr' + (++uid);
      el.classList.add('aqad');
      el.innerHTML = head(title || 'شركاء مميزون', rowId) + '<div class="aqad-row" id="' + rowId + '">' + l.map(function (a) {
        return '<a class="aqad-logo" href="' + esc(a.link_url || '#') + '" data-ad="' + a.id + '"' + (/^https?:/.test(a.link_url || '') ? ' target="_blank" rel="noopener sponsored"' : '') + '><div style="' + (a.image_url ? "background-image:url('" + esc(a.image_url) + "')" : '') + '">' + (a.image_url ? '' : esc(a.title)) + '</div><span>' + esc(a.title) + '</span></a>';
      }).join('') + '</div>';
      wire(el);
    });
  }
  function banner(el, opts) {
    css();
    opts = opts || {};
    fetchAds().then(function (all) {
      var b = all.filter(function (a) { return a.style === 'banner'; })[0];
      if (b) {
        el.innerHTML = '<a class="aqbn" href="' + esc(b.link_url || '#') + '" data-ad="' + b.id + '">' + (b.image_url ? '<span class="ic" style="background:#fff center/cover url(\'' + esc(b.image_url) + '\')"></span>' : '<span class="ic"><i class="fas fa-bullhorn"></i></span>') +
          '<span><b>' + esc(b.title) + '</b><small>' + esc(b.subtitle || '') + '</small></span><i class="fas fa-arrow-left go"></i></a>';
        wire(el);
      }
    });
    el.innerHTML = '<a class="aqbn" href="' + esc(opts.href || 'broker-registration.html') + '"><span class="ic"><i class="fas fa-certificate"></i></span><span><b>' + esc(opts.title || 'هل حصلت على شارة التوثيق؟') + '</b><small>' + esc(opts.sub || 'ظهور أكثر لإعلاناتك، وثقة أعلى عند العملاء') + '</small></span><i class="fas fa-arrow-left go"></i></a>';
  }

  // ---------------- شاهدته مؤخرًا ----------------
  function track(item) {
    if (!item || !item.url) return;
    var l = LS.get('aq_recent_views', []).filter(function (x) { return x.url !== item.url; });
    l.unshift({ url: item.url, title: String(item.title || '').slice(0, 120), img: item.img || '', price: item.price || '', priceAED: item.priceAED != null ? Number(item.priceAED) : null, priceSuffix: item.priceSuffix || '', sub: String(item.sub || '').slice(0, 80), tag: item.tag || '', at: Date.now() });
    LS.set('aq_recent_views', l.slice(0, 20));
  }
  function recent() { return LS.get('aq_recent_views', []); }
  function trackSearch(s) {
    if (!s || !s.url) return;
    var l = LS.get('aq_recent_searches', []).filter(function (x) { return x.url !== s.url; });
    l.unshift({ url: s.url, title: s.title, sub: s.sub || '', icon: s.icon || 'fa-magnifying-glass', at: Date.now() });
    LS.set('aq_recent_searches', l.slice(0, 8));
  }

  // صف أفقي عام: items = [{url,img,price,t1,t2,tag}]
  function rail(el, title, items, opts) {
    css(); opts = opts || {};
    // صور Unsplash تُطلب بحجم البطاقة وبصيغة أخف بدل الحجم الأصلي
    var thumb = function (u) { u = u || ''; return /^https:\/\/images\.unsplash\.com\//.test(u) ? u.replace(/\?.*$/, '') + '?auto=format&fm=webp&q=60&w=420' : u; };
    if (!items || !items.length) { el.hidden = true; return; }
    el.hidden = false;
    var rowId = 'aqadr' + (++uid);
    el.classList.add('aqad'); if (opts.dark) el.classList.add('aqr-dark');
    el.innerHTML = head(title, rowId).replace('</h2>', '</h2>' + (opts.more ? '<a href="' + esc(opts.more) + '" style="margin-inline-start:auto;color:var(--teal,#00857a);font-weight:900;text-decoration:none;font-size:14px">عرض الكل ←</a>' : '')) +
      '<div class="aqad-row" id="' + rowId + '">' + items.map(function (x) {
        if (opts.kind === 'search') return '<a class="aqr-s" href="' + esc(x.url) + '"><i class="fas ' + esc(x.icon || 'fa-magnifying-glass') + '"></i><span><b>' + esc(x.title) + '</b><small>' + esc(x.sub || '') + '</small></span></a>';
        if (opts.kind === 'budget') return '<a class="aqr-bud" href="' + esc(x.url) + '">' + esc(x.t1) + '<small>' + esc(x.t2 || '') + '</small></a>';
        return '<a class="aqr-c" href="' + esc(x.url) + '"><div class="im" style="background-image:url(\'' + esc(thumb(x.img)) + '\')">' + (x.tag ? '<span class="tg">' + esc(x.tag) + '</span>' : '') + '</div><div class="tx">' +
          (x.price ? '<div class="pr">' + esc(x.price) + '</div>' : '') + '<div class="t1">' + esc(x.t1 || '') + '</div><div class="t2">' + esc(x.t2 || '') + '</div></div></a>';
      }).join('') + '</div>';
    wire(el);
  }

  // ---------------- شريط التنقل السفلي (الجوال): أهم ما يحتاجه الزائر ----------------
  function sheetOpts(title, items) {
    var ov = document.createElement('div'); ov.className = 'aqs-ov';
    ov.innerHTML = '<div class="aqs-sheet"><div class="aqs-hd"><h3>' + esc(title) + '</h3><button class="aqs-x" data-x aria-label="إغلاق">✕</button></div><div class="aqs-body" style="overflow:auto">' +
      items.map(function (x) { return '<a class="aqs-opt" href="' + x[0] + '"' + (x[4] ? ' data-act="' + x[4] + '"' : '') + '><i class="fas ' + x[1] + '"></i><span><b>' + esc(x[2]) + '</b><small>' + esc(x[3] || '') + '</small></span></a>'; }).join('') + '</div></div>';
    document.body.appendChild(ov);
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('[data-x]')) { ov.remove(); return; }
      var a = e.target.closest('[data-act]');
      if (a && a.dataset.act === 'login') { e.preventDefault(); ov.remove(); if (typeof window.openLoginModal === 'function') window.openLoginModal(); else location.href = 'pro.html'; }
    };
  }
  function openAdd() {
      sheetOpts('ماذا تريد أن تعلن؟', [
        ['add-property.html', 'fa-building', 'عقار للبيع أو الإيجار', 'للوسطاء والمكاتب والمطوّرين'], ['sell-or-rent.html', 'fa-house-user', 'أنا مالك وأريد بيع عقاري أو تأجيره', 'نوصلك بوسيط مرخّص'], ['add-property.html?stay=1', 'fa-umbrella-beach', 'وحدة إقامة قصيرة', 'إيجار يومي أو شهري'],
        ['add-car.html?kind=car', 'fa-car-side', 'سيارة', 'بيع أو إيجار'], ['add-car.html?kind=moto', 'fa-motorcycle', 'دراجة نارية', 'بيع أو إيجار'],
        ['add-car.html?kind=yacht', 'fa-ship', 'يخت أو قارب', 'بيع أو إيجار ورحلات'], ['add-car.html?deal=parts', 'fa-gears', 'قطع غيار أو ورشة صيانة', 'للمحلات والورش ومراكز الخدمة']]);
    }
  function bottomNav(active) {
    css();
    if (document.querySelector('.aqbnav')) return;
    var page = (location.pathname.split('/').pop() || 'index.html');
    if (!active) active = { 'index.html': 'home', '': 'home', 'my.html': 'fav' }[page] || '';
    var n = document.createElement('nav'); n.className = 'aqbnav'; n.setAttribute('aria-label', 'التنقل السريع');
    var it = function (k, href, ic, label) { return '<a href="' + href + '" class="' + (k === active ? 'on' : '') + '"><i class="fas ' + ic + '"></i>' + label + '</a>'; };
    n.innerHTML = it('home', 'index.html', 'fa-house', 'الرئيسية') +
      '<button type="button" data-sec class="' + (active === 'sec' ? 'on' : '') + '"><i class="fas fa-grip"></i>الأقسام</button>' +
      '<button type="button" class="add" data-add><i class="fas fa-plus"></i>أضف إعلانك</button>' +
      it('fav', 'my.html', 'fa-heart', 'المفضلة') +
      '<button type="button" data-me><i class="fas fa-user"></i>حسابي</button>';
    document.body.appendChild(n); document.body.classList.add('aq-has-bnav');
    // إخفاء الشريط السفلي وأزرار الطفو تلقائيًا ما دامت أي نافذة أو قائمة منبثقة مفتوحة
    var ovPending = false;
    var ovCheck = function () {
      ovPending = false; var on = false;
      try {
        var st = document.elementsFromPoint(innerWidth / 2, innerHeight / 2);
        for (var i = 0; i < st.length; i++) {
          var el = st[i]; if (el === document.body || el === document.documentElement) break;
          var cs = getComputedStyle(el);
          if (cs.position !== 'fixed' || !(parseInt(cs.zIndex, 10) >= 10) || cs.visibility === 'hidden' || +cs.opacity < 0.1) continue;
          var r = el.getBoundingClientRect();
          if (r.width >= innerWidth * 0.9 && r.height >= innerHeight * 0.75) { on = true; break; }
        }
      } catch (e) {}
      document.body.classList.toggle('aq-ov-open', on);
    };
    var ovQueue = function () { if (!ovPending) { ovPending = true; requestAnimationFrame(ovCheck); } };
    try { new MutationObserver(ovQueue).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'open'] }); } catch (e) {}
    addEventListener('resize', ovQueue); ovQueue();
    n.querySelector('[data-sec]').onclick = function () {
      sheetOpts('الأقسام', [
        ['find.html', 'fa-magnifying-glass', 'البحث في الموقع', 'عقار، منطقة، وسيط، مشروع، خدمة'], ['area/', 'fa-chart-line', 'أسعار المناطق', 'سعر المتر والإيجارات والصفقات'],
        ['index.html#search', 'fa-building', 'العقارات', 'شراء وإيجار سنوي'], ['stays.html', 'fa-umbrella-beach', 'الإقامات القصيرة', 'إيجار يومي وشهري'],
        ['cars.html', 'fa-car-side', 'موتورات', 'سيارات، دراجات نارية، يخوت'], ['projects.html', 'fa-city', 'مشاريع على الخارطة', 'خطط سداد المطوّرين'],
        ['services-directory.html', 'fa-screwdriver-wrench', 'خدمات بيتك', 'صيانة، نقل، تنظيف، ديكور'], ['brokers-directory.html', 'fa-user-tie', 'الوسطاء والمكاتب', 'دليل الوسطاء المرخّصين'], ['agents.html', 'fa-magnifying-glass', 'ابحث عن وسيط', 'الوسطاء والمكاتب المرخّصون'], ['top-brokers.html', 'fa-trophy', 'أفضل الوسطاء', 'حسب الأداء الفعلي'], ['lands.html', 'fa-map', 'الأراضي والتملّك الحر', 'أين يحق لغير المواطنين التملّك'],
        ['map.html', 'fa-map-location-dot', 'الخريطة', 'العقارات حولك'], ['valuation.html', 'fa-chart-line', 'كم يساوي عقاري؟', 'تقدير السعر'], ['request.html', 'fa-paper-plane', 'اطلب عقارك', 'نرسل طلبك للوسطاء']]);
    };
    n.querySelector('[data-add]').onclick = openAdd;

    n.querySelector('[data-me]').onclick = function () {
      var c = sb(), go = function (u) {
        sheetOpts('حسابي', [['stays.html#mine', 'fa-calendar-check', 'حجوزاتي', 'حجوزات الإقامات القصيرة'], ['my.html', 'fa-bookmark', 'قوائمي', 'المفضلة والبحوث المحفوظة والإشعارات'], ['compare.html', 'fa-code-compare', 'المقارنة', 'العقارات التي اخترتها للمقارنة'], ['add-car.html#mine', 'fa-car', 'إعلانات موتورات', 'إعلاناتي وطلباتها'], ['pro.html', 'fa-briefcase', 'بوابة المهنيين', 'للوسطاء والمكاتب والمطوّرين']]
          .concat(u ? [] : [['#', 'fa-right-to-bracket', 'تسجيل الدخول أو إنشاء حساب', '', 'login']]));
      };
      if (!c) return go(null);
      c.auth.getSession().then(function (r) { go(r.data && r.data.session); }, function () { go(null); });
    };
  }


  // ---------------- مشاركة الرابط على وسائل التواصل ----------------
  // لكل إعلان صفحة مشاركة صغيرة في /s/ (تُبنى تلقائيًا عبر GitHub Actions) فيها صورة الإعلان وعنوانه وسعره،
  // فيظهر الرابط في واتساب وفيسبوك وإكس ببطاقة فيها صورة الإعلان بدل شعار الموقع.
  // يجلب صفحة المشاركة الجاهزة: إن وُجدت نأخذ رابطها ونص الإعلان المصغّر (السعر والمساحة والغرف والنوع…)
  var shareCache = {};
  function sharePage(key) {
    if (!shareCache[key]) shareCache[key] = fetch('/s/' + key + '.html', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : null; }).then(function (h) {
      if (!h || h.indexOf('aq-ad') < 0) return null;
      var m = h.match(/id="aq-ad">([\s\S]*?)<\/script>/), t = '';
      try { t = m ? JSON.parse(m[1]).text : ''; } catch (e) {}
      return { url: 'https://anaaqar.com/s/' + key + '.html', text: t || '' };
    }).catch(function () { return null; });
    return shareCache[key];
  }
  function shareKey(url) {
    try {
      var u = new URL(url, 'https://anaaqar.com/'), id = u.searchParams.get('id'), f = u.pathname.split('/').pop();
      if (!id) return null;
      var pre = { 'property-details.html': 'p-', 'stay.html': 'p-', 'car.html': 'c-', 'project.html': 'pr-' }[f];
      return pre ? (pre + id).replace(/[^\w.-]/g, '_') : null;
    } catch (e) { return null; }
  }
  // يحمّل صور الإعلان كملفات لإرسالها «إعلانًا مصغّرًا» (ألبوم صور + الوصف والرابط)
  function albumFiles(imgs) {
    return Promise.all(imgs.slice(0, 6).map(function (src, i) {
      var u = /images\.unsplash\.com/.test(src) ? src.replace(/\?.*$/, '') + '?q=80&w=1280&fm=jpg' : src;
      return fetch(u, { mode: 'cors' }).then(function (r) { return r.ok ? r.blob() : null; }).then(function (b) {
        if (!b || !/^image\//.test(b.type)) return null;
        var ext = (b.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
        return new File([b], 'anaaqar-' + (i + 1) + '.' + ext, { type: b.type });
      }).catch(function () { return null; });
    })).then(function (l) { return l.filter(Boolean); });
  }
  function canShareFiles() {
    if (window.AQNative && AQNative.canShareFiles) return true;
    try { return !!(navigator.share && navigator.canShare && navigator.canShare({ files: [new File(['x'], 'a.jpg', { type: 'image/jpeg' })] })); } catch (e) { return false; }
  }
  // opts: {url, title, images}
  function share(opts) {
    css();
    opts = opts || {};
    var url = opts.url || location.href, title = opts.title || document.title, adText = '';
    var msg = function (max) { var t = (adText || title) + '\n' + url; return max && t.length > max ? title.slice(0, max - url.length - 2) + '\n' + url : t; };
    var imgs = (opts.images && opts.images.length ? opts.images : (window.AQShareImgs && shareKey(url) && shareKey(url) === shareKey(location.href) ? window.AQShareImgs : [])) || [];
    imgs = imgs.filter(function (x) { return x && !/icon-app|logo/.test(x); });
    var e = encodeURIComponent;
    var copy = function (done) {
      var ok = function () { done && done(); toast('تم نسخ الرابط ✅'); };
      try { navigator.clipboard.writeText(url).then(ok, function () { fallback(); ok(); }); } catch (x) { fallback(); ok(); }
      function fallback() { var t = document.createElement('textarea'); t.value = url; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); } catch (y) {} t.remove(); }
    };
    // إنستغرام وتيك توك لا يقبلان رابطًا جاهزًا للنشر: ننسخ الرابط ثم نفتح التطبيق ليلصقه الزائر
    function nets() {
      var U = e(url), T = e(title), M = e(msg()), M5 = e(msg(500));
      return [
        ['whatsapp', 'واتساب', 'fa-whatsapp', '#25d366', 'https://api.whatsapp.com/send?text=' + M],
        ['facebook', 'فيسبوك', 'fa-facebook-f', '#1877f2', 'https://www.facebook.com/sharer/sharer.php?u=' + U],
        ['x', 'إكس', '<b style="font-size:22px;font-family:Arial,sans-serif">𝕏</b>', '#000000', 'https://twitter.com/intent/tweet?text=' + T + '&url=' + U],
        ['linkedin', 'لينكد إن', 'fa-linkedin-in', '#0a66c2', 'https://www.linkedin.com/sharing/share-offsite/?url=' + U],
        ['threads', 'ثريدز', '<b style="font-size:24px;font-family:Arial,sans-serif">@</b>', '#000000', 'https://www.threads.net/intent/post?text=' + M5],
        ['telegram', 'تيليجرام', 'fa-telegram', '#229ed9', 'https://t.me/share/url?url=' + U + '&text=' + e(adText || title)],
        ['instagram', 'إنستغرام', 'fa-instagram', 'linear-gradient(45deg,#f58529,#dd2a7b,#8134af)', 'https://www.instagram.com/', 1],
        ['tiktok', 'تيك توك', 'fa-tiktok', '#010101', 'https://www.tiktok.com/', 1]
      ].map(function (n) { return '<a href="' + n[4] + '" target="_blank" rel="noopener" data-net="' + n[0] + '"' + (n[5] ? ' data-paste="1"' : '') + '><span style="background:' + n[3] + '">' + (n[2].charAt(0) === '<' ? n[2] : '<i class="fab ' + n[2] + '"></i>') + '</span>' + n[1] + '</a>'; }).join('');
    }
    var album = imgs.length && canShareFiles();
    var ov = document.createElement('div'); ov.className = 'aqs-ov';
    ov.innerHTML = '<div class="aqs-sheet"><div class="aqs-hd"><h3>مشاركة</h3><button class="aqs-x" data-x aria-label="إغلاق">✕</button></div>' +
      '<p style="margin:0 0 12px;color:var(--muted,#64748b);font-weight:700;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' + esc(title) + '</p>' +
      (album ? '<button type="button" class="aqsh-album" data-album><span class="th">' + imgs.slice(0, 3).map(function (u) { return '<i style="background-image:url(\'' + esc(u) + '\')"></i>'; }).join('') + '</span><span class="tx"><b>أرسل كإعلان مصغّر</b><small>' + Math.min(imgs.length, 6) + ' صور مع الوصف والرابط — واتساب وغيره</small></span><i class="fas fa-chevron-left"></i></button>' : '') +
      '<div class="aqsh-grid">' + nets() + '</div>' +
      '<div class="aqsh-link"><input readonly value="' + esc(url) + '" aria-label="الرابط" dir="ltr"><button type="button" data-copy><i class="fas fa-copy"></i> نسخ</button></div>' +
      (navigator.share || (window.AQNative && AQNative.shareLink) ? '<button type="button" class="aqsh-more" data-native><i class="fas fa-share-nodes"></i> تطبيقات أخرى</button>' : '') + '</div>';
    document.body.appendChild(ov);
    // رابط صفحة المشاركة (بصورة الإعلان) إن كانت جاهزة، وإلا يبقى رابط الإعلان نفسه
    var key = shareKey(url);
    var ready = key ? sharePage(key).then(function (sp) {
      if (!sp || !ov.isConnected) return;
      url = sp.url; adText = sp.text;
      ov.querySelector('.aqsh-grid').innerHTML = nets();
      ov.querySelector('.aqsh-link input').value = url;
    }) : Promise.resolve();
    var files = null;
    if (album) files = albumFiles(imgs);
    ov.addEventListener('click', function (ev) {
      if (ev.target === ov || ev.target.closest('[data-x]')) { ov.remove(); return; }
      if (ev.target.closest('[data-copy]')) { copy(); return; }
      if (ev.target.closest('[data-native]')) { var so = { title: title, text: adText || title, url: url }; (window.AQNative && AQNative.shareLink ? AQNative.shareLink(so) : navigator.share(so)).catch(function () {}); return; }
      var ab = ev.target.closest('[data-album]');
      if (ab) {
        if (ab.classList.contains('busy')) return;
        ab.classList.add('busy'); var sm = ab.querySelector('small'), old = sm.textContent; sm.textContent = 'جارٍ تجهيز الصور…';
        Promise.all([files, ready]).then(function (r) { var fl = r[0];
          if (!fl.length) { ab.classList.remove('busy'); sm.textContent = old; toast('تعذّر تحميل الصور، شارك الرابط بدلًا منها'); return; }
          if (window.AQNative && AQNative.canShareFiles) {
            return AQNative.shareFiles(fl, msg(), title).then(function () { ab.classList.remove('busy'); sm.textContent = old; }, function () { ab.classList.remove('busy'); sm.textContent = old; });
          }
          var data = { files: fl, text: msg() };
          if (navigator.canShare && !navigator.canShare(data)) data = { files: fl };
          return navigator.share(data).then(function () { ab.classList.remove('busy'); sm.textContent = old; }, function (err) {
            ab.classList.remove('busy');
            // انتهت مهلة الضغطة أثناء التحميل: الصور جاهزة الآن، ضغطة أخرى ترسلها فورًا
            sm.textContent = err && err.name === 'NotAllowedError' ? 'الصور جاهزة ✅ اضغط مرة أخرى للإرسال' : old;
          });
        });
        return;
      }
      var a = ev.target.closest('[data-paste]');
      if (a) { copy(); toast('نسخنا الرابط، الصقه في منشورك أو قصتك على ' + a.textContent.trim()); }
    });
  }
  function toast(m) {
    if (window.AQEngage && AQEngage.toast) return AQEngage.toast(m);
    var d = document.createElement('div'); d.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#192038;color:#fff;padding:11px 18px;border-radius:12px;font-weight:800;z-index:2147483647;font-family:Tajawal,sans-serif;max-width:90vw;text-align:center';
    d.textContent = m; document.body.appendChild(d); setTimeout(function () { d.remove(); }, 2800);
  }

  // ---------------- المفضلة لكل أنواع الإعلانات (إقامات، موتورات، مشاريع) ----------------
  var fav = {
    all: function () { return LS.get('aq_fav_items', []); },
    has: function (k) { return fav.all().some(function (x) { return x.k === k; }); },
    // item: {k, url, title, img, price, tag}
    toggle: function (item) {
      var l = fav.all(), i = -1;
      l.forEach(function (x, j) { if (x.k === item.k) i = j; });
      if (i > -1) l.splice(i, 1); else l.unshift(Object.assign({ at: Date.now() }, item));
      LS.set('aq_fav_items', l.slice(0, 200));
      toast(i > -1 ? 'أُزيل من المفضلة' : 'أُضيف إلى المفضلة ❤ — تجده في «قوائمي»');
      return i === -1;
    },
    remove: function (k) { LS.set('aq_fav_items', fav.all().filter(function (x) { return x.k !== k; })); }
  };
  // زرّا المشاركة والمفضلة فوق صورة الإعلان
  function galleryBtns(item) {
    var on = fav.has(item.k);
    return '<div class="aqg-btns"><button type="button" class="aqg-b ' + (on ? 'on' : '') + '" data-aqfav aria-label="أضف للمفضلة" title="المفضلة"><i class="fa' + (on ? 's' : 'r') + ' fa-heart"></i></button>' +
      '<button type="button" class="aqg-b" data-share-url="' + esc(item.url) + '" data-share-title="' + esc(item.title) + '" aria-label="مشاركة" title="مشاركة"><i class="fas fa-share-nodes"></i></button></div>';
  }
  function wireGallery(root, item) {
    var b = root.querySelector('[data-aqfav]'); if (!b) return;
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); var on = fav.toggle(item); b.classList.toggle('on', on); b.innerHTML = '<i class="fa' + (on ? 's' : 'r') + ' fa-heart"></i>'; };
  }

  window.AQAds = { strip: strip, logos: logos, banner: banner, rail: rail, track: track, recent: recent, trackSearch: trackSearch, bottomNav: bottomNav, openAdd: openAdd, share: share, fav: fav, galleryBtns: galleryBtns, wireGallery: wireGallery, fetchAds: fetchAds, HOUSE: HOUSE, esc: esc };
  // أي زر عليه data-share-url يفتح نافذة المشاركة (بطاقات الإعلانات في كل الصفحات)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-share-url]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var u = b.getAttribute('data-share-url');
    try { u = new URL(u, 'https://anaaqar.com/').href; } catch (x) {}
    var im = (b.getAttribute('data-share-imgs') || '').split('|').filter(Boolean);
    share({ url: u, title: b.getAttribute('data-share-title') || document.title, images: im.length ? im : null });
  }, true);
  css();
  function boot() {
    document.querySelectorAll('[data-aq-ads]').forEach(function (el) { strip(el); });
    // الشريط السفلي في كل الصفحات العامة، إلا الصفحات التي فيها شريط حجز أو تواصل خاص بها
    var pg = (location.pathname.split('/').pop() || 'index.html');
    // صفحات الإعلان المفرد (مشروع، ملف وسيط أو مطوّر): زر مشاركة عائم
    if (/^(broker-profile|individual-broker-profile|developer-profile|broker-directory-profile)\.html/.test(pg) && !document.querySelector('.aqsh-fab')) {
      var f = document.createElement('button'); f.type = 'button'; f.className = 'aqsh-fab'; f.setAttribute('aria-label', 'مشاركة');
      f.innerHTML = '<i class="fas fa-share-nodes"></i> مشاركة'; f.onclick = function () { share({ url: location.href, title: document.title }); };
      document.body.appendChild(f);
    }
    if (!/^(pro|dashboard|add-property|add-car|stay|car|property-details|admin|map)/.test(pg) && location.pathname.indexOf('/admin/') < 0) bottomNav('');
    document.querySelectorAll('[data-aq-logos]').forEach(function (el) { logos(el, el.getAttribute('data-title')); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
