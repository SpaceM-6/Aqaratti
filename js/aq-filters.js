/* فلاتر البحث المتقدمة في الصفحة الرئيسية لأنا عقار
   السعر والمساحة (من/إلى)، الغرف والحمامات، نوع العقار، الفرش، الفاخر، البحر، القرب من المعالم، المزايا، حالة الإنجاز.
   العقار الذي أدخل صاحبه هذه البيانات يُفلتر بها مباشرة، وغيره يُستنتج من عنوانه ووصفه ومنطقته. */
(function () {
  'use strict';
  const SQFT = 10.7639;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- القوائم ----------
  const UNITS = {
    residential: [['apartment', 'شقة'], ['studio', 'استوديو'], ['villa', 'فيلا'], ['townhouse', 'تاون هاوس'], ['penthouse', 'بنتهاوس'], ['duplex', 'دوبلكس'], ['chalet', 'شاليه'], ['hotel_apt', 'شقق فندقية']],
    commercial: [['office', 'مكتب'], ['shop', 'محل تجاري'], ['warehouse', 'مستودع'], ['showroom', 'معرض'], ['land', 'أرض'], ['building', 'مبنى كامل']]
  };
  const UNIT_WORDS = { apartment: /شقة|شقق(?! فندقية)/, studio: /استوديو|ستوديو/, villa: /فيلا|فلة|فيلّا/, townhouse: /تاون ?هاوس/, penthouse: /بنتهاوس|بنت هاوس/, duplex: /دوبلكس|دوبليكس/, chalet: /شاليه/, hotel_apt: /شقق فندقية|شقة فندقية/,
    office: /مكتب/, shop: /محل/, warehouse: /مستودع|مخزن/, showroom: /معرض/, land: /أرض/, building: /مبنى كامل|بناية كاملة|عمارة/ };
  const NEAR = [['beach', '🏖️ البحر والشاطئ'], ['metro', '🚇 مترو'], ['mall', '🛒 مول'], ['school', '🏫 مدارس'], ['university', '🎓 جامعة'], ['hospital', '🏥 مستشفى'], ['mosque', '🕌 مسجد'], ['park', '🌳 حديقة'], ['supermarket', '🥦 سوبرماركت'], ['airport', '✈️ المطار']];
  const AMEN = [['pool', 'مسبح'], ['gym', 'نادي رياضي'], ['parking', 'موقف سيارات'], ['balcony', 'شرفة'], ['maid', 'غرفة خادمة'], ['central_ac', 'تكييف مركزي'], ['security', 'حراسة وأمن'], ['garden', 'حديقة خاصة'], ['pets', 'يُسمح بالحيوانات الأليفة'], ['kids', 'منطقة ألعاب أطفال']];
  const AMEN_WORDS = { pool: /مسبح|حمام سباحة|pool/i, gym: /نادي رياضي|جيم|صالة رياضية|gym/i, parking: /موقف|مواقف|باركنج|جراج|كراج|parking/i, balcony: /شرفة|بلكون|تراس/, maid: /غرفة (خادمة|خادمه|عاملة)/, central_ac: /تكييف مركزي/, security: /حراسة|أمن على مدار|أمن 24/, garden: /حديقة خاصة|حديقة/, pets: /حيوانات أليفة/, kids: /ألعاب أطفال|منطقة أطفال/ };

  // مناطق معروفة (الاستنتاج للعقارات التي لم يحدد صاحبها هذه البيانات)
  const AREA = {
    beachfront: ['نخلة جميرا', 'النخلة', 'جميرا بيتش', 'JBR', 'جزيرة المرجان', 'جزر دبي', 'بلوواترز', 'بيتشفرونت', 'Beachfront', 'السعديات', 'جزيرة الحديريات'],
    near_sea: ['دبي مارينا', 'مارينا', 'Marina', 'جميرا 1', 'جميرا 2', 'جميرا 3', 'أم سقيم', 'الصفوح', 'لؤلؤة جميرا', 'ميناء راشد', 'دبي هاربر', 'مدينة دبي الملاحية', 'الممزر', 'جزيرة الريم', 'الراحة', 'كورنيش'],
    metro: ['دبي مارينا', 'مارينا', 'أبراج بحيرات جميرا', 'JLT', 'وسط مدينة دبي', 'داون تاون', 'Downtown', 'الخليج التجاري', 'Business Bay', 'ديرة', 'بر دبي', 'الكرامة', 'البرشاء', 'ديسكفري جاردنز', 'الفرجان', 'الجداف', 'القصيص', 'الرقة', 'المركز المالي', 'DIFC', 'مدينة دبي للإنترنت', 'الصفوح', 'جبل علي'],
    mall: ['وسط مدينة دبي', 'داون تاون', 'Downtown', 'دبي مارينا', 'مارينا', 'البرشاء', 'ديرة', 'جميرا بيتش', 'JBR', 'دبي هيلز', 'مردف', 'ديسكفري جاردنز', 'الكرامة', 'جزيرة ياس', 'جزيرة الريم'],
    airport: ['ديرة', 'القصيص', 'مردف', 'الكرامة', 'الجداف', 'دبي الجنوب', 'الغرهود', 'الطوار'],
    school: ['البرشاء', 'المرابع العربية', 'دبي هيلز', 'الينابيع', 'تلال الإمارات', 'مردف', 'القرهود', 'الورقاء', 'واحة دبي للسيليكون', 'قرية جميرا الدائرية', 'JVC'],
    park: ['دبي هيلز', 'المرابع العربية', 'الخليج التجاري', 'مردف', 'قرية جميرا الدائرية', 'JVC', 'الصفوح']
  };
  const NEAR_WORDS = { beach: /بحر|شاطئ|بيتش/, metro: /مترو/, mall: /مول|مركز تسوق/, school: /مدرس/, university: /جامع(ة|ات)|كلية/, hospital: /مستشفى|مستشفيات/, mosque: /مسجد|جامع /, park: /حديقة|منتزه|بارك/, supermarket: /سوبر ?ماركت|هايبر/, airport: /مطار/ };
  const normAr = (v) => String(v || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\u064B-\u0652\u0640]/g, '').replace(/\s+/g, ' ').trim();
  const inArea = (t, k) => AREA[k].some((a) => t.toLowerCase().includes(a.toLowerCase()));

  // ---------- استنتاج صفات العقار ----------
  const cache = new WeakMap();
  function attrs(p) {
    if (cache.has(p)) return cache.get(p);
    const t = `${p.title || ''} ${p.description || ''} ${p.propertyType || ''} ${p.area || ''} ${p.city || ''}`;
    const tl = t.toLowerCase();
    const commercial = /تجاري|مكتب|محل|مستودع|ورشة|معرض|مصنع/.test(p.propertyType || '') || /^(office|shop|warehouse|showroom|land|building)$/.test(p.unitType || '');
    let unit = p.unitType || '';
    if (!unit) {
      const src = (p.propertyType || '') + ' ' + (p.title || '');
      for (const k of ['penthouse', 'townhouse', 'villa', 'duplex', 'chalet', 'hotel_apt', 'studio', 'office', 'shop', 'warehouse', 'showroom', 'land', 'building', 'apartment']) { if (UNIT_WORDS[k].test(src)) { unit = k; break; } }
      if (unit === 'apartment' && p.bedrooms === 0) unit = 'studio';
      if (!unit) unit = commercial ? 'office' : 'apartment';
    }
    let furn = p.furnishing || null;
    if (!furn) furn = /غير مفروش|بدون فرش|unfurnished/i.test(t) ? 'unfurnished' : /مفروش(ة)? جزئي|نصف مفروش|شبه مفروش/.test(t) ? 'partly' : /مفروش|مؤثث|furnished/i.test(t) ? 'furnished' : null;
    const price = Number(p.priceAED || p.price || 0);
    const luxury = p.isLuxury === true || /فاخر|فخم|لوكس|luxury/i.test(t) || unit === 'penthouse' || (p.dealType === 'rent' ? price >= 400000 : price >= 5000000);
    let sea = p.seaAccess || null;
    if (!sea) {
      if (/على البحر مباشرة|واجهة (بحرية|مائية)|شاطئية|شاطئ خاص|beachfront/i.test(t) || inArea(t, 'beachfront')) sea = 'beachfront';
      else if (/إطلالة (بحرية|على البحر|على المارينا)|اطلالة بحرية|sea view/i.test(t)) sea = 'sea_view';
      else if (/بحر|شاطئ/.test(t) || inArea(t, 'near_sea')) sea = 'near_sea';
    }
    const amen = new Set(p.amenities || []);
    Object.keys(AMEN_WORDS).forEach((k) => { if (AMEN_WORDS[k].test(t)) amen.add(k); });
    const near = new Set(p.nearby || []);
    Object.keys(NEAR_WORDS).forEach((k) => { if (NEAR_WORDS[k].test(t)) near.add(k); });
    ['metro', 'mall', 'airport', 'school', 'park'].forEach((k) => { if (inArea(t, k)) near.add(k); });
    if (sea) near.add('beach');
    const a = { commercial, unit, furn, luxury, sea, amen, near, area: Number(p.area_m2 || 0), price, beds: p.bedrooms, baths: p.bathrooms };
    cache.set(p, a);
    void tl;
    return a;
  }

  // ---------- حالة الفلاتر ----------
  const blank = () => ({ pmin: '', pmax: '', amin: '', amax: '', aunit: 'm2', cat: '', units: [], beds: [], baths: [], furn: '', luxury: false, sea: '', near: [], amen: [], status: '', dev: '', noComm: false, verified: false, tour: false, offer: false, place: '', rent: '', cheques: [], by: '', age: '', permit: false });
  let S = blank();
  const save = () => { try { sessionStorage.setItem('aq_filters', JSON.stringify(S)); } catch (e) {} };

  function match(p) {
    const a = attrs(p);
    // حدّا السعر (من/إلى) تطبّقهما خانتا السعر في البحث الرئيسي، وتُزامَن معهما خانتا هذه القائمة
    // الحد الأقصى للسعر تطبّقه خانة «السعر الأقصى» في البحث الرئيسي (تُزامَن معها هذه الخانة)
    const k = S.aunit === 'sqft' ? 1 / SQFT : 1;
    if (S.amin !== '' && (!a.area || a.area < +S.amin * k)) return false;
    if (S.amax !== '' && (!a.area || a.area > +S.amax * k)) return false;
    if (S.cat === 'residential' && a.commercial) return false;
    if (S.cat === 'commercial' && !a.commercial) return false;
    if (S.units.length && !S.units.includes(a.unit)) return false;
    if (S.beds.length) { const b = a.beds == null ? -1 : +a.beds; if (!S.beds.some((x) => x === '6+' ? b >= 6 : +x === b)) return false; }
    if (S.baths.length) { const b = a.baths == null ? -1 : +a.baths; if (!S.baths.some((x) => x === '5+' ? b >= 5 : +x === b)) return false; }
    if (S.furn && a.furn !== S.furn) return false;
    if (S.luxury && !a.luxury) return false;
    if (S.sea === 'beachfront' && a.sea !== 'beachfront') return false;
    if (S.sea === 'sea_view' && !['beachfront', 'sea_view'].includes(a.sea)) return false;
    if (S.sea === 'near_sea' && !a.sea) return false;
    if (S.near.length && !S.near.every((x) => a.near.has(x))) return false;
    if (S.amen.length && !S.amen.every((x) => a.amen.has(x))) return false;
    if (S.status && (p.completionStatus || 'ready') !== S.status) return false;
    // المطوّر: ما حدده المعلن، وإلا يُبحث عن اسمه في عنوان الإعلان ووصفه
    if (S.dev) { const d = normAr(S.dev); if (!normAr(`${p.developerName || ''} ${p.title || ''} ${p.description || ''}`).includes(d)) return false; }
    if (S.noComm && !(p.noCommission === true || /^\s*0+(\.0+)?\s*%?\s*$/.test(String(p.commission ?? 'x')))) return false;
    if (S.verified && !p.isVerified) return false;
    if (S.tour && !p.has3DTour) return false;
    if (S.offer && !p.hasOffer) return false;
    // المنطقة أو المبنى: ما حدده المعلن، وإلا يُبحث في العنوان والوصف
    if (S.place) { const q = normAr(S.place); if (!normAr(`${p.area || ''} ${p.building || ''} ${p.title || ''} ${p.description || ''}`).includes(q)) return false; }
    if (S.rent && !(p.dealType === 'rent' && (p.rentPeriod || 'yearly') === S.rent)) return false;
    if (S.cheques.length && !S.cheques.some((x) => x === '6+' ? +p.cheques >= 6 : +p.cheques === +x)) return false;
    if (S.by === 'broker' && /تطوير|developer/i.test(p.brokerRole || '')) return false;
    if (S.by === 'developer' && !/تطوير|developer/i.test(p.brokerRole || '')) return false;
    if (S.age) { const t = Date.parse(p.createdAt || ''); if (!t || Date.now() - t > +S.age * 864e5) return false; }
    if (S.permit && !p.permitNumber) return false;
    return true;
  }
  function activeCount() {
    let n = 0;
    if (S.pmin !== '' || S.pmax !== '') n++; if (S.amin !== '' || S.amax !== '') n++;
    ['cat', 'furn', 'sea', 'status', 'dev', 'place', 'rent', 'by', 'age'].forEach((k) => { if (S[k]) n++; });
    ['units', 'beds', 'baths', 'near', 'amen', 'cheques'].forEach((k) => { if (S[k].length) n++; });
    ['luxury', 'noComm', 'verified', 'tour', 'offer', 'permit'].forEach((k) => { if (S[k]) n++; });
    return n;
  }
  // مطابقة «قريب من» في القائمة المنسدلة الموجودة أعلى البحث
  function nearMatch(p, key) {
    if (!key) return true;
    const m = { beach: 'beach', metro: 'metro', mall: 'mall', school: 'school', hospital: 'hospital', mosque: 'mosque', park: 'park', supermarket: 'supermarket', airport: 'airport', clinic: 'hospital', pharmacy: 'supermarket', gym: 'gym', church: 'church' }[key] || key;
    const a = attrs(p);
    if (m === 'gym') return a.amen.has('gym') || /نادي|جيم/.test(p.title + ' ' + (p.description || ''));
    if (m === 'church') return /كنيسة/.test(p.title + ' ' + (p.description || ''));
    return a.near.has(m);
  }

  // ---------- الواجهة ----------
  const css = `
  .aqf-btn{position:relative;display:inline-flex;align-items:center;gap:8px;border:1.5px solid rgba(0,168,150,.5);background:#fff;color:#0f172a;border-radius:12px;padding:10px 16px;font:800 14.5px Tajawal,sans-serif;cursor:pointer;min-height:46px}
  [data-theme="dark"] .aqf-btn{background:#162039;color:#e2e8f0}
  .aqf-btn .n{background:#e11d48;color:#fff;border-radius:999px;font-size:12px;min-width:22px;height:22px;display:inline-grid;place-items:center;padding:0 6px}
  .aqf-btn .n:empty{display:none}
  .aqf-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(2,8,23,.55);display:flex;align-items:flex-end;justify-content:center;font-family:Tajawal,sans-serif;direction:rtl}
  .aqf-sheet{--c:#ffffff;--i:#0f172a;--m:#64748b;--l:#e2e8f0;--t:#00857a;--ts:#e6f7f5;background:var(--c);color:var(--i);width:min(720px,100%);max-height:92vh;max-height:92dvh;border-radius:22px 22px 0 0;display:flex;flex-direction:column;animation:aqfUp .25s ease-out}
  [data-theme="dark"] .aqf-sheet{--c:#0f172a;--i:#e2e8f0;--m:#94a3b8;--l:#2b3654;--ts:#0f2e33}
  @media(min-width:760px){.aqf-ov{align-items:center}.aqf-sheet{border-radius:22px;max-height:88vh;max-height:88dvh}}
  @keyframes aqfUp{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
  .aqf-h{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid var(--l)}
  .aqf-h b{font-size:19px;font-weight:900}.aqf-h button{border:0;background:none;color:var(--i);font-size:22px;cursor:pointer;width:40px;height:40px}
  .aqf-b{overflow-y:auto;padding:6px 18px 18px;flex:1}
  .aqf-s{padding:14px 0;border-bottom:1px solid var(--l)}.aqf-s:last-child{border:0}
  .aqf-s>h4{margin:0 0 10px;font-size:15.5px;font-weight:900;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .aqf-s>h4 small{color:var(--m);font-weight:700;font-size:12.5px}
  .aqf-rg{display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center}
  .aqf-rg input{width:100%;min-width:0;border:1.5px solid var(--l);background:var(--c);color:var(--i);border-radius:12px;padding:11px 12px;font:inherit;font-size:15px;outline:none}
  .aqf-dev{width:100%;border:1.5px solid var(--l);background:var(--c);color:var(--i);border-radius:12px;padding:11px 12px;font:inherit;font-size:15px;outline:none}.aqf-dev:focus{border-color:var(--t)}
  .aqf-rg input:focus{border-color:var(--t)}.aqf-rg span{color:var(--m);font-weight:800}
  .aqf-ch{display:flex;flex-wrap:wrap;gap:8px}
  .aqf-ch button{border:1.5px solid var(--l);background:var(--c);color:var(--i);border-radius:999px;padding:8px 14px;font:inherit;font-weight:800;font-size:14px;cursor:pointer;min-height:40px}
  .aqf-ch button.on{background:var(--t);border-color:var(--t);color:#fff}
  .aqf-sw{display:flex;align-items:center;justify-content:space-between;gap:12px;font-weight:800;padding:6px 0;cursor:pointer}
  .aqf-sw input{width:46px;height:26px;appearance:none;-webkit-appearance:none;background:var(--l);border-radius:999px;position:relative;cursor:pointer;flex:0 0 auto;transition:.2s}
  .aqf-sw input::after{content:'';position:absolute;top:3px;right:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:.2s;box-shadow:0 1px 3px rgba(0,0,0,.3)}
  .aqf-sw input:checked{background:var(--t)}.aqf-sw input:checked::after{right:23px}
  .aqf-sw small{display:block;color:var(--m);font-weight:600;font-size:12.5px}
  .aqf-u{display:inline-flex;border:1.5px solid var(--l);border-radius:10px;overflow:hidden}.aqf-u button{border:0;background:var(--c);color:var(--i);padding:5px 10px;font:inherit;font-weight:800;font-size:12.5px;cursor:pointer}.aqf-u button.on{background:var(--t);color:#fff}
  .aqf-f{display:flex;gap:10px;padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--l)}
  .aqf-f button{border:0;border-radius:14px;padding:13px 16px;font:inherit;font-weight:900;font-size:15.5px;cursor:pointer}
  .aqf-clear{background:transparent;color:var(--i);text-decoration:underline}.aqf-go{flex:1;background:var(--t);color:#fff}
  .aqf-quick{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:10px 0 0;padding:2px 0}.aqf-quick::-webkit-scrollbar{display:none}.aqf-quick button{flex:0 0 auto;border:1.5px solid #d7dde8;background:#fff;color:#192038;border-radius:999px;padding:8px 14px;min-height:38px;font:800 13px Tajawal,sans-serif;cursor:pointer;white-space:nowrap}.aqf-quick button.on{background:#00857a;border-color:#00857a;color:#fff}[data-theme=dark] .aqf-quick button{background:#1e293b;color:#e2e8f0;border-color:#334155}[data-theme=dark] .aqf-quick button.on{background:#00857a;color:#fff}
  .aqf-tags{display:flex;gap:6px;flex-wrap:wrap;margin:10px 0 0}.aqf-tags button{border:0;background:#e6f7f5;color:#006e64;border-radius:999px;padding:5px 12px;font:800 13px Tajawal,sans-serif;cursor:pointer}
  .aqf-hint{color:var(--m);font-size:12.5px;margin:8px 0 0}`;

  function chips(key, list, multi) {
    return `<div class="aqf-ch" data-k="${key}" data-multi="${multi ? 1 : 0}">${list.map(([v, t]) => `<button type="button" data-v="${esc(v)}" class="${(multi ? S[key].includes(v) : S[key] === v) ? 'on' : ''}">${esc(t)}</button>`).join('')}</div>`;
  }
  function sw(key, title, sub) { return `<label class="aqf-sw"><span>${title}${sub ? `<small>${sub}</small>` : ''}</span><input type="checkbox" data-sw="${key}" ${S[key] ? 'checked' : ''}></label>`; }

  let ov = null;
  // أسماء المطوّرين لاقتراحات فلتر «المطوّر» (تُجلب مرة واحدة)
  let devNames = [];
  function loadDevNames() {
    if (devNames.length || typeof supabaseClient === 'undefined') return;
    (async () => { let data = []; for (let off = 0; off < 5000; off += 1000) { const r = await supabaseClient.from('developers').select('name_ar,name_en').order('name_ar').range(off, off + 999); if (r.error || !r.data) break; data = data.concat(r.data); if (r.data.length < 1000) break; } return { data }; })().then(({ data }) => {
      const set = new Set(); (data || []).forEach((d) => { if (d.name_ar) set.add(d.name_ar.trim()); if (d.name_en) set.add(d.name_en.trim()); });
      devNames = [...set].sort((a, b) => a.localeCompare(b, 'ar'));
      const dl = document.getElementById('aqfDevList'); if (dl) dl.innerHTML = devNames.map((n) => `<option value="${esc(n)}"></option>`).join('');
    }, () => {});
  }
  // أسماء المناطق والمباني من العقارات المعروضة فعلًا (اقتراحات خانة «المنطقة أو المبنى»)
  function placeOptions() {
    let list = [];
    try { if (typeof getAllProperties === 'function') list = getAllProperties() || []; } catch (e) {}
    const m = new Map();
    list.forEach((p) => [p.area, p.building].forEach((v) => { const t = String(v || '').trim(); if (t && t.length <= 40) m.set(t, (m.get(t) || 0) + 1); }));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 300).map(([t]) => `<option value="${esc(t)}"></option>`).join('');
  }
  // لا نعرض خيارًا لا يُرجع أي عقار من المعروض حاليًا (قاعدة: لا حقل بلا نتيجة)
  function pool() { try { return typeof getAllProperties === 'function' ? (getAllProperties() || []) : []; } catch (e) { return []; } }
  const TESTS = {
    rent: (p, v) => p.dealType === 'rent' && (p.rentPeriod || 'yearly') === v,
    by: (p, v) => v === 'developer' ? /تطوير|developer/i.test(p.brokerRole || '') : !/تطوير|developer/i.test(p.brokerRole || ''),
    age: (p, v) => { const t = Date.parse(p.createdAt || ''); return !!t && Date.now() - t <= +v * 864e5; },
    permit: (p) => !!p.permitNumber, verified: (p) => !!p.isVerified, tour: (p) => !!p.has3DTour, offer: (p) => !!p.hasOffer,
    noComm: (p) => p.noCommission === true || /^\s*0+(\.0+)?\s*%?\s*$/.test(String(p.commission ?? 'x')), luxury: (p) => attrs(p).luxury,
  };
  function has(key, v) { const L = pool(); if (!L.length) return true; const t = TESTS[key]; return !t || L.some((p) => t(p, v)); }
  // خيارات مجموعة لا تُعرض إلا ما له نتائج؛ «الكل» يبقى دائمًا، وإن لم يبقَ غيره تختفي المجموعة
  function avail(key, list) { const f = list.filter(([v]) => v === '' || has(key, v) || S[key] === v); return f.some(([v]) => v !== '') ? f : null; }
  function sec(title, key, list) { const f = avail(key, list); return f ? `<div class="aqf-s"><h4>${title}</h4>${chips(key, f, false)}</div>` : ''; }
  function swIf(key, title, sub) { return has(key) || S[key] ? sw(key, title, sub) : ''; }
  // قسم مدة الإيجار يظهر إلا إذا كان البحث عن البيع فقط
  function rentOn() { const d = document.getElementById('deal'); return !d || d.value !== 'sale'; }
  // فلتر عدد الشيكات لا يظهر إلا إذا وُجدت إعلانات حدّد أصحابها عدد الشيكات (لا خيار بلا نتيجة)
  function hasCheques() { try { return typeof getAllProperties === 'function' && (getAllProperties() || []).some((p) => +p.cheques > 0); } catch (e) { return false; } }
  function open() {
    loadDevNames();
    if (!document.getElementById('aqfCss')) { const st = document.createElement('style'); st.id = 'aqfCss'; st.textContent = css; document.head.appendChild(st); }
    // السعر الأقصى المكتوب في خانة البحث الرئيسية يظهر هنا
    const mp = document.getElementById('maxPriceInput'); if (mp) S.pmax = mp.value.trim(); const np = document.getElementById('minPriceInput'); if (np) S.pmin = np.value.trim();
    ov = document.createElement('div'); ov.className = 'aqf-ov';
    const devOptions = devNames.map((n) => `<option value="${esc(n)}"></option>`).join('');
    const unitList = S.cat === 'commercial' ? UNITS.commercial : S.cat === 'residential' ? UNITS.residential : UNITS.residential.concat(UNITS.commercial);
    ov.innerHTML = `<div class="aqf-sheet" role="dialog" aria-modal="true" aria-label="الفلاتر">
      <div class="aqf-h"><b>الفلاتر</b><button type="button" data-x aria-label="إغلاق">×</button></div>
      <div class="aqf-b">
        <div class="aqf-s"><h4>السعر <small>بالدرهم</small></h4><div class="aqf-rg"><input data-in="pmin" type="number" inputmode="numeric" placeholder="من" value="${esc(S.pmin)}"><span>إلى</span><input data-in="pmax" type="number" inputmode="numeric" placeholder="إلى" value="${esc(S.pmax)}"></div></div>
        <div class="aqf-s"><h4>المنطقة أو المبنى</h4><input data-in="place" class="aqf-dev" type="text" list="aqfPlaceList" autocomplete="off" placeholder="مثال: دبي مارينا، وسط مدينة دبي، الخليج التجاري" value="${esc(S.place)}"><datalist id="aqfPlaceList">${placeOptions()}</datalist></div>
        <div class="aqf-s"><h4>نوع العقار</h4>${chips('cat', [['', 'الكل'], ['residential', 'سكني'], ['commercial', 'تجاري']], false)}<div style="height:10px"></div>${chips('units', unitList, true)}</div>
        <div class="aqf-s"><h4>غرف النوم</h4>${chips('beds', [['0', 'استوديو'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6+', '6 وأكثر']], true)}</div>
        <div class="aqf-s"><h4>الحمامات</h4>${chips('baths', [['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5+', '5 وأكثر']], true)}</div>
        <div class="aqf-s"><h4>المساحة <span class="aqf-u" data-unit><button type="button" data-u="m2" class="${S.aunit === 'm2' ? 'on' : ''}">متر²</button><button type="button" data-u="sqft" class="${S.aunit === 'sqft' ? 'on' : ''}">قدم²</button></span></h4>
          <div class="aqf-rg"><input data-in="amin" type="number" inputmode="numeric" placeholder="من" value="${esc(S.amin)}"><span>إلى</span><input data-in="amax" type="number" inputmode="numeric" placeholder="إلى" value="${esc(S.amax)}"></div></div>
        <div class="aqf-s"><h4>حالة الإنجاز</h4>${chips('status', [['', 'الكل'], ['ready', 'جاهز'], ['off_plan', 'على الخارطة'], ['under_construction', 'تحت الإنشاء']], false)}</div>
        <div class="aqf-s"><h4>الفرش</h4>${chips('furn', [['', 'الكل'], ['furnished', 'مفروش'], ['unfurnished', 'غير مفروش'], ['partly', 'مفروش جزئيًا']], false)}</div>
        ${rentOn() && avail('rent', [['', 'الكل'], ['yearly', 'سنوي'], ['monthly', 'شهري']]) ? `<div class="aqf-s"><h4>مدة الإيجار</h4>${chips('rent', avail('rent', [['', 'الكل'], ['yearly', 'سنوي'], ['monthly', 'شهري']]), false)}${hasCheques() ? `<div style="height:12px"></div><h4 style="margin:0 0 10px;font-size:14.5px;font-weight:900">عدد الشيكات</h4>${chips('cheques', [['1', 'شيك واحد'], ['2', '2'], ['4', '4'], ['6+', '6 وأكثر']], true)}` : ''}</div>` : ''}
        <div class="aqf-s"><h4>المزايا</h4>${chips('amen', AMEN, true)}</div>
        <div class="aqf-s"><h4>قريب من</h4>${chips('near', NEAR, true)}</div>
        <div class="aqf-s"><h4>البحر والإطلالة</h4>${chips('sea', [['', 'الكل'], ['beachfront', 'على البحر مباشرة'], ['sea_view', 'إطلالة بحرية (Sea View)'], ['near_sea', 'قريب من البحر']], false)}</div>
        ${has('luxury') || S.luxury ? `<div class="aqf-s">${sw('luxury', '✨ عقارات فاخرة (Luxury)', 'عقارات راقية بتشطيبات ومواقع مميزة')}</div>` : ''}
        <div class="aqf-s"><h4>المطوّر العقاري</h4><input data-in="dev" class="aqf-dev" type="text" list="aqfDevList" autocomplete="off" placeholder="مثال: إعمار، داماك، نخيل" value="${esc(S.dev)}"><datalist id="aqfDevList">${devOptions}</datalist></div>
        ${avail('by', [['', 'الكل'], ['broker', 'وسيط أو مكتب'], ['developer', 'مطوّر']]) && has('by', 'broker') && has('by', 'developer') ? sec('من نشر الإعلان', 'by', [['', 'الكل'], ['broker', 'وسيط أو مكتب'], ['developer', 'مطوّر']]) : ''}
        ${sec('تاريخ النشر', 'age', [['', 'أي وقت'], ['1', 'آخر 24 ساعة'], ['7', 'آخر 7 أيام'], ['30', 'آخر 30 يومًا']])}
        <div class="aqf-s">${swIf('permit', 'إعلانات بتصريح من دائرة الأراضي', 'يظهر عليها رقم تصريح الإعلان (Trakheesi)')}${swIf('verified', 'إعلانات موثّقة')}${swIf('tour', 'فيها جولة افتراضية 3D')}${swIf('offer', 'عليها عرض أو خصم')}${swIf('noComm', 'بدون عمولة')}
          <p class="aqf-hint">بعض الصفات تُستنتج من وصف الإعلان ومنطقته إذا لم يحددها المعلن.</p></div>
      </div>
      <div class="aqf-f"><button type="button" class="aqf-clear" data-clear>مسح الكل</button><button type="button" class="aqf-go" data-go>عرض النتائج</button></div></div>`;
    document.body.appendChild(ov);
    document.documentElement.style.overflow = 'hidden';
    const close = () => { if (!ov) return; ov.remove(); ov = null; document.documentElement.style.overflow = ''; };
    ov.addEventListener('click', (e) => {
      if (e.target === ov || e.target.closest('[data-x]')) return close();
      const u = e.target.closest('[data-u]');
      if (u) { const old = S.aunit, nw = u.dataset.u; if (old !== nw) { const f = nw === 'sqft' ? SQFT : 1 / SQFT; ['amin', 'amax'].forEach((k) => { if (S[k] !== '') S[k] = String(Math.round(+S[k] * f)); ov.querySelector(`[data-in="${k}"]`).value = S[k]; }); S.aunit = nw; } ov.querySelectorAll('[data-u]').forEach((b) => b.classList.toggle('on', b === u)); return refresh(); }
      const b = e.target.closest('.aqf-ch button');
      if (b) {
        const box = b.parentNode, k = box.dataset.k, v = b.dataset.v;
        if (box.dataset.multi === '1') { const i = S[k].indexOf(v); if (i === -1) S[k].push(v); else S[k].splice(i, 1); b.classList.toggle('on'); }
        else { S[k] = v; box.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b)); }
        if (k === 'cat') { S.units = []; close(); open(); return; }
        return refresh();
      }
      if (e.target.closest('[data-clear]')) { S = blank(); ['maxPriceInput', 'minPriceInput'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; }); close(); open(); return; }
      if (e.target.closest('[data-go]')) { close(); apply(); }
    });
    ov.querySelectorAll('[data-in]').forEach((i) => i.addEventListener('input', () => { S[i.dataset.in] = i.value.trim(); if (i.dataset.in === 'pmax' || i.dataset.in === 'pmin') { const m = document.getElementById(i.dataset.in === 'pmax' ? 'maxPriceInput' : 'minPriceInput'); if (m) m.value = S[i.dataset.in]; } refresh(); }));
    ov.querySelectorAll('[data-sw]').forEach((i) => i.addEventListener('change', () => { S[i.dataset.sw] = i.checked; refresh(); }));
    refresh();
  }
  let rt;
  function refresh() {
    save(); badge();
    clearTimeout(rt);
    rt = setTimeout(() => {
      if (!ov) return;
      let n = null;
      try { if (typeof window.aqBuildSearchPredicate === 'function' && typeof getAllProperties === 'function') { const pr = window.aqBuildSearchPredicate(); n = getAllProperties().filter(pr).length; } } catch (e) {}
      const go = ov.querySelector('[data-go]');
      if (!pool().length) n = null;
      go.textContent = n == null ? 'عرض النتائج' : n ? `عرض ${n.toLocaleString('en-US')} عقار` : 'لا نتائج — خفّف الفلاتر';
    }, 120);
  }
  function apply() {
    const mp = document.getElementById('maxPriceInput'); if (mp) mp.value = S.pmax; const np = document.getElementById('minPriceInput'); if (np) np.value = S.pmin;
    save(); badge(); tags(); renderQuick();
    if (typeof window.executeSearch === 'function') window.executeSearch();
  }
  function badge() { document.querySelectorAll('[data-aqf-count]').forEach((el) => { el.textContent = activeCount() || ''; }); }
  const LABEL = (k, v) => {
    const f = (list) => (list.find((x) => x[0] === v) || [, v])[1];
    return { units: () => f(UNITS.residential.concat(UNITS.commercial)), beds: () => v === '0' ? 'استوديو' : v === '6+' ? '6 غرف وأكثر' : v + ' غرف', baths: () => v === '5+' ? '5 حمامات وأكثر' : v + ' حمام', near: () => 'قريب من ' + f(NEAR).replace(/^\S+\s/, ''), amen: () => f(AMEN) }[k]();
  };
  function tags() {
    const box = document.getElementById('aqfTags'); if (!box) return;
    const t = [];
    const mp = document.getElementById('maxPriceInput'); S.pmax = mp ? mp.value.trim() : S.pmax; const np = document.getElementById('minPriceInput'); S.pmin = np ? np.value.trim() : S.pmin;
    if (S.pmin !== '' || S.pmax !== '') t.push(['price', 'السعر ' + (S.pmin !== '' ? 'من ' + Number(S.pmin).toLocaleString('en-US') + ' ' : '') + (S.pmax !== '' ? 'حتى ' + Number(S.pmax).toLocaleString('en-US') : '') + ' درهم']);
    if (S.amin !== '' || S.amax !== '') t.push(['area', 'المساحة ' + (S.amin !== '' ? 'من ' + S.amin + ' ' : '') + (S.amax !== '' ? 'حتى ' + S.amax : '') + (S.aunit === 'sqft' ? ' قدم²' : ' م²')]);
    if (S.cat) t.push(['cat', S.cat === 'commercial' ? 'تجاري' : 'سكني']);
    ['units', 'beds', 'baths', 'near', 'amen'].forEach((k) => S[k].forEach((v) => t.push([k + ':' + v, LABEL(k, v)])));
    if (S.furn) t.push(['furn', { furnished: 'مفروش', unfurnished: 'غير مفروش', partly: 'مفروش جزئيًا' }[S.furn]]);
    if (S.sea) t.push(['sea', { beachfront: 'على البحر مباشرة', sea_view: 'إطلالة بحرية', near_sea: 'قريب من البحر' }[S.sea]]);
    if (S.dev) t.push(['dev', 'المطوّر: ' + S.dev]);
    if (S.status) t.push(['status', { ready: 'جاهز', off_plan: 'على الخارطة', under_construction: 'تحت الإنشاء' }[S.status]]);
    if (S.place) t.push(['place', S.place]);
    if (S.rent) t.push(['rent', S.rent === 'monthly' ? 'إيجار شهري' : 'إيجار سنوي']);
    S.cheques.forEach((v) => t.push(['cheques:' + v, v === '1' ? 'شيك واحد' : v === '6+' ? '6 شيكات وأكثر' : v + ' شيكات']));
    if (S.by) t.push(['by', S.by === 'developer' ? 'من مطوّر' : 'من وسيط أو مكتب']);
    if (S.age) t.push(['age', { 1: 'آخر 24 ساعة', 7: 'آخر 7 أيام', 30: 'آخر 30 يومًا' }[S.age]]);
    [['luxury', 'فاخر'], ['noComm', 'بدون عمولة'], ['verified', 'موثّق'], ['tour', 'جولة 3D'], ['offer', 'عليه عرض'], ['permit', 'بتصريح']].forEach(([k, l]) => { if (S[k]) t.push([k, l]); });
    box.innerHTML = t.map(([k, l]) => `<button type="button" data-rm="${esc(k)}" aria-label="إزالة ${esc(l)}">${esc(l)} ×</button>`).join('');
    box.hidden = !t.length;
  }
  function removeTag(k) {
    if (k === 'price') { S.pmin = ''; S.pmax = ''; ['maxPriceInput', 'minPriceInput'].forEach((id) => { const el = document.getElementById(id); if (el) el.value = ''; }); } else if (k === 'area') { S.amin = ''; S.amax = ''; }
    else if (k.includes(':')) { const [a, v] = k.split(':'); S[a] = S[a].filter((x) => x !== v); }
    else if (typeof S[k] === 'boolean') S[k] = false; else S[k] = '';
    apply();
  }

  // أزرار فلترة سريعة: تظهر فقط إن كان لها نتائج في المعروض الآن (أو كانت مفعّلة)
  const QUICK = [
    ['status', 'ready', 'جاهز', (p) => (p.completionStatus || 'ready') === 'ready'],
    ['status', 'off_plan', 'على الخارطة', (p) => p.completionStatus === 'off_plan'],
    ['noComm', true, 'بدون عمولة', TESTS.noComm],
    ['furn', 'furnished', 'مفروش', (p) => attrs(p).furn === 'furnished'],
    ['near', 'metro', 'قرب المترو', (p) => attrs(p).near.has('metro')],
    ['sea', 'beachfront', 'على البحر', (p) => attrs(p).sea === 'beachfront'],
    ['verified', true, 'موثّق', TESTS.verified],
    ['offer', true, 'عليه عرض', TESTS.offer],
  ];
  const isOn = (k, v) => (Array.isArray(S[k]) ? S[k].includes(v) : S[k] === v);
  function renderQuick() {
    const box = document.getElementById('aqfQuick'); if (!box) return;
    const L = pool();
    const html = QUICK.map(([k, v, l, t], i) => {
      const on = isOn(k, v);
      if (!on) {
        // لا نعرض زرًا لا يغيّر النتائج (لا نتيجة له، أو كل المعروض يطابقه)
        if (!L.length) return '';
        let n = 0; for (const p of L) { try { if (t(p)) n++; } catch (e) {} }
        if (!n || n === L.length) return '';
      }
      return `<button type="button" data-q="${i}" class="${on ? 'on' : ''}" aria-pressed="${on}">${esc(l)}</button>`;
    }).join('');
    box.innerHTML = html; box.hidden = !html;
  }
  function toggleQuick(i) {
    const [k, v] = QUICK[i];
    if (Array.isArray(S[k])) S[k] = isOn(k, v) ? S[k].filter((x) => x !== v) : S[k].concat(v);
    else if (typeof v === 'boolean') S[k] = !S[k];
    else S[k] = isOn(k, v) ? '' : v;
    apply();
  }

  function mount() {
    const bar = document.querySelector('.pearl-action-bar .hero-center-badges');
    if (!bar || document.getElementById('aqfOpen')) return;
    const btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'aqfOpen'; btn.className = 'hero-badge-btn aqf-btn';
    btn.innerHTML = '<i class="fas fa-sliders"></i> الفلاتر <span class="n" data-aqf-count></span>';
    btn.onclick = open;
    bar.insertBefore(btn, bar.firstChild);
    const tg = document.createElement('div'); tg.id = 'aqfTags'; tg.className = 'aqf-tags'; tg.hidden = true;
    const card = document.querySelector('.pearl-search-card'); if (card) card.appendChild(tg);
    tg.addEventListener('click', (e) => { const b = e.target.closest('[data-rm]'); if (b) removeTag(b.dataset.rm); });
    const qk = document.createElement('div'); qk.id = 'aqfQuick'; qk.className = 'aqf-quick'; qk.hidden = true; qk.setAttribute('aria-label', 'فلترة سريعة');
    // في صفحة النتائج شريط البحث صف أفقي، فنضع الأزرار صفًا مستقلًا تحته
    if (card && card.classList.contains('bar')) card.parentNode.insertBefore(qk, card.nextSibling); else if (card) card.insertBefore(qk, tg);
    qk.addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) toggleQuick(+b.dataset.q); });
    // تظهر الأزرار حين تصل الإعلانات
    let tries = 0; const iv = setInterval(() => { renderQuick(); if (pool().length || ++tries > 60) clearInterval(iv); }, 500);
    if (!document.getElementById('aqfCss')) { const st = document.createElement('style'); st.id = 'aqfCss'; st.textContent = css; document.head.appendChild(st); }
    badge(); tags();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  window.AQFilters = { open, match, attrs, nearMatch, state: () => S, activeCount, apply, renderQuick };
})();
