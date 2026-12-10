/* صفحة الإعلان: «التكلفة الحقيقية» و«المقارنة بالصفقات الرسمية» و«المصاريف السنوية».
   - البيع في دبي: السعر + رسوم دائرة الأراضي 4% + أمين التسجيل + رسوم سند الملكية + عمولة الوسيط المعتادة.
   - الإيجار السنوي في دبي: الشيك الأول + التأمين + عمولة الوكالة + إيجاري + تأمين هيئة الكهرباء والمياه، وتوزيع الشيكات.
   الرسوم حسب ما تعلنه دائرة الأراضي والأملاك وهيئة كهرباء ومياه دبي (تُراجَع دوريًا)؛ العمولة والتأمين حسب الاتفاق.
   يُستدعى من property-details.html بعد تحميل الإعلان: AQDeal.render(property) */
(function () {
  'use strict';
  const FEES = {
    // دائرة الأراضي والأملاك — تسجيل بيع عقار
    dldPct: 0.04,
    trusteeLow: 2100, trusteeHigh: 4200, trusteeCut: 500000, // 2,000 / 4,000 درهم + 5% ضريبة
    titleAdmin: 580, // سند الملكية والخريطة ورسوم المعرفة والابتكار (تقريبًا)
    agentSalePct: 0.02, vat: 0.05,
    mortgagePct: 0.0025, mortgageFixed: 290,
    // الإيجار
    ejari: 220, dewaApt: 2000, dewaVilla: 4000, dewaActivation: 155,
    depositUnfurnished: 0.05, depositFurnished: 0.10, agentRentPct: 0.05, housingPct: 0.05,
  };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // نحترم عملة العرض التي اختارها الزائر إن وُجدت
  const money = (aed) => {
    try { if (typeof window.formatPriceAED === 'function') return window.formatPriceAED(Math.round(aed)); } catch (e) {}
    return Math.round(aed).toLocaleString('en-US') + ' درهم';
  };
  const isDubai = (p) => /دبي|dubai/i.test(String(p.city || '') + ' ' + String(p.emirate || ''));
  const isVilla = (p) => /فيلا|فلة|villa|تاون|townhouse/i.test(String(p.propertyType || '') + ' ' + String(p.title || ''));
  const noComm = (p) => p.noCommission === true || /^\s*0+(\.0+)?\s*%?\s*$/.test(String(p.commission ?? 'x'));
  const SQFT = 10.7639;

  function css() {
    if (document.getElementById('aqDealCss')) return;
    const st = document.createElement('style'); st.id = 'aqDealCss';
    st.textContent = `
      .aqd-rows{display:grid;gap:2px;margin-top:6px}
      .aqd-row{display:flex;justify-content:space-between;align-items:baseline;gap:10px;padding:8px 0;border-bottom:1px dashed #e2e8f0;font-size:14px}
      .aqd-row span{color:#475569;font-weight:700}.aqd-row b{color:#192038;font-weight:900;white-space:nowrap;direction:ltr}
      .aqd-row small{display:block;color:#94a3b8;font-weight:700;font-size:11.5px;margin-top:2px}
      .aqd-total{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;background:#e6f7f5;border-radius:12px;padding:12px 14px}
      .aqd-total span{font-weight:900;color:#006e64}.aqd-total b{font-size:18px;font-weight:900;color:#192038;direction:ltr}
      .aqd-note{font-size:12px;color:#64748b;font-weight:700;line-height:1.7;margin:10px 0 0}
      .aqd-chq{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
      .aqd-chq i{font-style:normal;background:#f1f5f9;border-radius:8px;padding:6px 10px;font-size:12.5px;font-weight:800;color:#192038;direction:ltr}
      [data-theme=dark] .aqd-row b,[data-theme=dark] .aqd-total b,[data-theme=dark] .aqd-chq i{color:#e2e8f0}
      [data-theme=dark] .aqd-total{background:#0f3b37}[data-theme=dark] .aqd-chq i{background:#1e293b}`;
    document.head.appendChild(st);
  }
  const row = (label, val, sub) => `<div class="aqd-row"><span>${esc(label)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><b>${val}</b></div>`;
  const card = (id, title, icon, inner) => `<div class="info-section-card" id="${id}"><div class="info-card-title"><i class="fas ${icon}" style="color:#00857a"></i> ${esc(title)}</div>${inner}</div>`;

  function saleCard(p, P) {
    const dld = P * FEES.dldPct;
    const trustee = P < FEES.trusteeCut ? FEES.trusteeLow : FEES.trusteeHigh;
    const agent = noComm(p) ? 0 : P * FEES.agentSalePct * (1 + FEES.vat);
    const total = P + dld + trustee + FEES.titleAdmin + agent;
    const off = p.completionStatus === 'off_plan' || p.completionStatus === 'under_construction';
    return card('aqdCost', 'التكلفة الحقيقية للشراء', 'fa-wallet', `
      <div class="aqd-rows">
        ${row('سعر العقار', money(P))}
        ${row('رسوم دائرة الأراضي والأملاك', money(dld), '4% من السعر، ويدفعها المشتري عادةً')}
        ${row('رسوم أمين التسجيل', money(trustee), 'شاملة الضريبة')}
        ${row('رسوم سند الملكية والإجراءات', money(FEES.titleAdmin), 'تقريبًا')}
        ${noComm(p) ? row('عمولة الوسيط', '0', 'هذا الإعلان بدون عمولة على المشتري') : row('عمولة الوسيط', money(agent), 'المعتاد 2% + الضريبة، وتُحدَّد بالاتفاق')}
      </div>
      <div class="aqd-total"><span>المبلغ الإجمالي التقريبي</span><b>${money(total)}</b></div>
      <p class="aqd-note">${off ? 'العقار على الخارطة: يُسجَّل في نظام «أوقود» إلى حين التسليم، وقد تختلف الرسوم الإدارية قليلًا. ' : ''}إن اشتريت بتمويل عقاري تُضاف رسوم تسجيل الرهن: 0.25% من مبلغ القرض + 290 درهمًا. الأرقام تقديرية حسب الرسوم المعلنة لدائرة الأراضي والأملاك.</p>`);
  }

  function rentCard(p, R) {
    const furnished = p.furnishing === 'furnished' || /مفروش(?!ة? جزئي)/.test(String(p.title || '')) && !/غير مفروش/.test(String(p.title || ''));
    const n = Math.max(1, Math.min(12, Number(p.cheques) || 0)) || 0;
    const chq = n ? R / n : null;
    const deposit = R * (furnished ? FEES.depositFurnished : FEES.depositUnfurnished);
    const agent = noComm(p) ? 0 : R * FEES.agentRentPct * (1 + FEES.vat);
    const dewa = (isVilla(p) ? FEES.dewaVilla : FEES.dewaApt) + FEES.dewaActivation;
    const first = chq || R;
    const total = first + deposit + agent + FEES.ejari + dewa;
    return card('aqdCost', 'ما تدفعه عند توقيع العقد', 'fa-wallet', `
      <div class="aqd-rows">
        ${row(n ? 'الشيك الأول' : 'الإيجار السنوي', money(first), n ? (n === 1 ? 'شيك واحد للسنة كاملة' : `من ${n} شيكات`) : 'لم يحدد المعلن عدد الشيكات')}
        ${row('التأمين (يُسترد)', money(deposit), furnished ? '10% من الإيجار للمفروش عادةً' : '5% من الإيجار لغير المفروش عادةً')}
        ${noComm(p) ? row('عمولة الوكالة', '0', 'هذا الإعلان بدون عمولة') : row('عمولة الوكالة', money(agent), 'المعتاد 5% + الضريبة، وتُحدَّد بالاتفاق')}
        ${row('تسجيل العقد في «إيجاري»', money(FEES.ejari), 'تقريبًا')}
        ${row('تأمين وتفعيل الكهرباء والماء', money(dewa), isVilla(p) ? 'تأمين الفيلا يُسترد عند المغادرة' : 'تأمين الشقة يُسترد عند المغادرة')}
      </div>
      <div class="aqd-total"><span>المبلغ التقريبي عند التوقيع</span><b>${money(total)}</b></div>
      ${n > 1 ? `<div class="aqd-chq">${Array.from({ length: n }, (_, i) => `<i>${i + 1} · ${money(chq)}</i>`).join('')}</div>` : ''}
      <p class="aqd-note">رسوم السكن لبلدية دبي: 5% من الإيجار السنوي (${money(R * FEES.housingPct)} في السنة)، تُضاف شهريًا إلى فاتورة الكهرباء والماء. الأرقام تقديرية حسب الرسوم المعلنة، والتأمين والعمولة حسب الاتفاق.</p>`);
  }

  // المصاريف السنوية التي أدخلها المعلن (رسوم الخدمة للمبنى وموقف السيارة)
  function yearlyCard(p) {
    const psf = Number(p.serviceChargePsf || 0), park = Number(p.parkingFee || 0);
    const areaFt = Number(p.area_m2 || 0) * SQFT;
    const sc = psf && areaFt ? psf * areaFt : 0;
    if (!sc && !park && !p.chillerIncluded) return '';
    return card('aqdYearly', 'مصاريف سنوية يدفعها المالك', 'fa-calendar-days', `
      <div class="aqd-rows">
        ${sc ? row('رسوم الخدمة للمبنى', money(sc), psf + ' درهم لكل قدم² سنويًا') : ''}
        ${park ? row('موقف السيارة', money(park), 'سنويًا') : ''}
        ${p.chillerIncluded ? row('التبريد', 'مشمول', 'لا تُدفع رسوم تبريد منفصلة') : ''}
      </div>
      <p class="aqd-note">كما أدخلها المعلن. رسوم الخدمة يحددها مؤشر رسوم الخدمة لدى دائرة الأراضي لكل مبنى.</p>`);
  }

  // المقارنة بصفقات دائرة الأراضي المسجلة في المنطقة (آخر 12 شهرًا)
  async function official(p, P) {
    const box = document.getElementById('aqdCost') || document.getElementById('secMortgage');
    const area = p.area || p.location || '';
    if (!box || !window.AQAreas || !area || !p.area_m2 || !P) return;
    const A = AQAreas.find(area); if (!A) return;
    const rent = p.dealType === 'rent';
    if (rent && p.rentPeriod && p.rentPeriod !== 'yearly') return;
    const mr = await AQAreas.marketRows([...(A.dld || []), A.ar]);
    const seg = !rent && AQAreas.summarize(mr, 'sale', 'ready') && p.completionStatus !== 'off_plan' ? 'ready' : 'all';
    const s = AQAreas.summarize(mr, rent ? 'rent' : 'sale', seg);
    if (!s || !s.ppm || s.deals < 10) return;
    const mine = P / Number(p.area_m2), ratio = mine / s.ppm, diff = Math.round((ratio - 1) * 100);
    const lvl = ratio <= 0.92 ? ['أقل من متوسط الصفقات الرسمية', '#16a34a'] : ratio >= 1.12 ? ['أعلى من متوسط الصفقات الرسمية', '#e11d48'] : ['قريب من متوسط الصفقات الرسمية', '#d97706'];
    const pos = Math.max(3, Math.min(97, 50 + diff * 1.4));
    box.insertAdjacentHTML('afterend', card('aqdDld', 'مقارنة بالصفقات المسجلة رسميًا', 'fa-landmark', `
      <p style="margin:6px 0 0;font-weight:800"><b style="color:${lvl[1]}">${esc(lvl[0])}</b> <span dir="ltr">(${diff > 0 ? '+' : ''}${diff}%)</span></p>
      <div class="aqd-rows">
        ${row('سعر المتر في هذا الإعلان', money(mine))}
        ${row(rent ? 'وسيط إيجار المتر المسجل في ' + A.ar : 'وسيط سعر المتر المسجل في ' + A.ar, money(s.ppm), 'آخر 12 شهرًا')}
        ${row(rent ? 'عدد عقود الإيجار' : 'عدد صفقات البيع', s.deals.toLocaleString('en-US'))}
      </div>
      <div class="aqi-meter" style="margin-top:10px"><i style="left:${pos}%"></i></div>
      <p class="aqd-note">المصدر: البيانات المفتوحة لدائرة الأراضي والأملاك. المتوسط يشمل كل أنواع الوحدات في المنطقة، فالموقع داخل المنطقة والطابق والإطلالة تغيّر السعر. <a href="areas.html?a=${encodeURIComponent(A.ar)}">تفاصيل المنطقة ←</a></p>`));
  }

  function loadAreas() {
    return new Promise((res) => {
      if (window.AQAreas) return res();
      const s = document.createElement('script'); s.src = 'js/aq-areas.js?v=118'; s.onload = res; s.onerror = res; document.head.appendChild(s);
    });
  }

  async function render(p) {
    try {
      if (!p || document.getElementById('aqdCost')) return;
      css();
      const P = Number(p.priceAED || p.price || 0);
      const anchor = document.getElementById('secMortgage');
      if (!anchor || !P) return;
      let html = '';
      if (isDubai(p)) {
        if (p.dealType === 'rent') { if (!p.rentPeriod || p.rentPeriod === 'yearly') html += rentCard(p, P); }
        else html += saleCard(p, P);
      }
      html += yearlyCard(p);
      if (html) anchor.insertAdjacentHTML('beforebegin', html);
      await loadAreas();
      await official(p, P);
    } catch (e) { /* لا نكسر صفحة الإعلان أبدًا */ }
  }
  window.AQDeal = { render, FEES };
})();
