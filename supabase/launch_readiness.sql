-- ============================================================================
-- جاهزية الإطلاق لـ«أنا عقار» (ديسمبر 2026)
--   ١) تصريح الإعلان (Trakheesi) إلزامي لعقارات دبي على مستوى قاعدة البيانات، لا في الواجهة فقط:
--      لا يُعتمد إعلان بيع أو إيجار سنوي/شهري في دبي بلا رقم تصريح (الإيجار اليومي له تصريح بيت العطلات المنفصل).
--      + عمود صورة رمز QR الرسمي للتصريح.
--   ٢) إعدادات عامة يقرؤها الموقع (aq_public_settings)، أولها: إظهار الإعلانات التجريبية أو إخفاؤها.
-- يُنفَّذ مرة واحدة من Supabase → SQL Editor (آمن لو أُعيد تشغيله).
-- ============================================================================

-- ---------- ١) تصريح الإعلان ----------
alter table public.properties add column if not exists permit_number text;
alter table public.properties add column if not exists permit_qr_url text;

create or replace function public.aq_require_dubai_permit()
returns trigger
language plpgsql
as $$
begin
  if new.status = 'approved'
     and lower(btrim(coalesce(new.city, ''))) in ('دبي', 'dubai')
     and coalesce(new.rent_period, '') <> 'daily'
     and coalesce(btrim(new.permit_number), '') = ''
     and (tg_op = 'INSERT'
          or old.status is distinct from new.status
          or old.city is distinct from new.city
          or old.permit_number is distinct from new.permit_number) then
    raise exception 'permit_required: رقم تصريح الإعلان (Trakheesi) إلزامي لعقارات دبي قبل اعتماد الإعلان'
      using errcode = 'P0001';
  end if;
  if new.permit_qr_url is not null and new.permit_qr_url !~ '^https://' then
    new.permit_qr_url := null;
  end if;
  return new;
end;
$$;

drop trigger if exists aq_require_dubai_permit on public.properties;
create trigger aq_require_dubai_permit
  before insert or update on public.properties
  for each row execute function public.aq_require_dubai_permit();

-- عدد الشيكات للإيجار السنوي (فلتر «عدد الشيكات» يظهر فقط حين توجد إعلانات حددته)
alter table public.properties add column if not exists cheques smallint check (cheques is null or cheques between 1 and 12);

-- ---------- ٢) الإعدادات العامة ----------
create table if not exists public.aq_public_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.aq_public_settings enable row level security;
drop policy if exists aq_public_settings_read on public.aq_public_settings;
create policy aq_public_settings_read on public.aq_public_settings for select using (true);
drop policy if exists aq_public_settings_admin_write on public.aq_public_settings;
create policy aq_public_settings_admin_write on public.aq_public_settings for all to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
grant select on public.aq_public_settings to anon, authenticated;
grant insert, update on public.aq_public_settings to authenticated;

-- demo_listings: auto = تظهر حتى يصل عدد الإعلانات الحقيقية المعتمدة إلى 50 (السلوك السابق)
--                hide = مخفية عن الجميع (يوم الإطلاق)   show = ظاهرة دائمًا
insert into public.aq_public_settings (key, value) values ('demo_listings', 'auto')
on conflict (key) do nothing;

-- للتأكد: إعلانات دبي المعتمدة الحالية التي ليس لها رقم تصريح (تبقى كما هي، لكن تعديلها يتطلب الرقم)
select count(*) filter (where status = 'approved') as approved_total,
       count(*) filter (where status = 'approved' and lower(btrim(coalesce(city, ''))) in ('دبي', 'dubai')
                          and coalesce(rent_period, '') <> 'daily' and coalesce(btrim(permit_number), '') = '') as dubai_without_permit
  from public.properties;
