-- ============================================================================
-- دليل الخدمات (ديسمبر 2026): ثلاثة أقسام جديدة يحتاجها المشتري في دبي
--   mortgage  = التمويل العقاري (وسطاء الرهن)
--   valuation = التقييم العقاري
--   trustee   = مكاتب أمناء التسجيل (Trustee) التي تُنقل عن طريقها الملكية
-- يُضيفها إلى قيود الجداول فقط؛ لا يحذف ولا يغيّر أي بيانات.
-- يُنفَّذ مرة واحدة من Supabase → SQL Editor (آمن لو أُعيد تشغيله).
-- ============================================================================

alter table public.service_providers drop constraint if exists service_providers_category_check;
alter table public.service_providers add constraint service_providers_category_check
  check (category in ('legal', 'residency', 'engineering', 'contracting', 'interior', 'property_services', 'property_mgmt', 'maintenance', 'cleaning', 'pest', 'garden', 'pools', 'lighting', 'smart_home', 'security', 'fire_safety', 'cctv', 'movers', 'domestic', 'care', 'pets', 'car_rental', 'immigration', 'recruitment', 'mortgage', 'valuation', 'trustee'));

-- سياسة إرسال طلب الخدمة: نضيف الأقسام الجديدة إلى قائمتها الحالية كما هي في قاعدة البيانات (دون إعادة كتابة بقية شروطها)
do $$
declare w text;
begin
  select with_check into w from pg_policies
   where schemaname = 'public' and tablename = 'service_requests' and policyname = 'Anyone can submit a service request';
  if w is null then raise notice 'policy not found'; return; end if;
  if position('mortgage' in w) > 0 then return; end if;
  w := replace(w, '''recruitment''::text', '''recruitment''::text, ''mortgage''::text, ''valuation''::text, ''trustee''::text');
  w := replace(w, '''recruitment'')', '''recruitment'', ''mortgage'', ''valuation'', ''trustee'')');
  execute 'drop policy "Anyone can submit a service request" on public.service_requests';
  execute format('create policy "Anyone can submit a service request" on public.service_requests for insert to anon, authenticated with check (%s)', w);
end $$;

select position('mortgage' in with_check) > 0 as requests_ok,
       (select pg_get_constraintdef(oid) like '%trustee%' from pg_constraint where conname = 'service_providers_category_check') as providers_ok
  from pg_policies where tablename = 'service_requests' and policyname = 'Anyone can submit a service request';
