-- ============================================================================
-- تنبيه الإدارة بكل مستخدم جديد في «أنا عقار» (الموقع والتطبيق)
--   • يُسجَّل كل حساب جديد في جدول aq_signups مع: البريد، الاسم، الهاتف، نوع الحساب،
--     الدولة التقريبية (من شبكة الاتصال عبر Cloudflare — لا يُحفظ عنوان IP)، المنطقة الزمنية،
--     المنصة (الموقع / تطبيق أندرويد / تطبيق iOS / تطبيق الويب)، الجهاز ونظامه، لغة الجهاز،
--     صفحة التسجيل، ومصدر أول زيارة (إن وُجد في إحصاء الزيارات).
--   • يظهر في لوحة التحكم ← «المستخدمون الجدد» مع عدّاد لغير المقروء وتنبيه فوري.
--   • يرسل بريدًا فوريًا عبر الدالة السحابية notify-admin (نفس آلية notify_triggers.sql).
-- يعتمد على: public.is_app_admin()، والجدول app_private_settings (notify_triggers.sql)، وإضافة pg_net.
-- يُنفَّذ مرة واحدة من Supabase → SQL Editor (آمن لو أُعيد تشغيله).
-- ============================================================================
create extension if not exists pg_net with schema extensions;

create table if not exists public.aq_signups (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  created_at   timestamptz not null default now(),
  email        text,
  full_name    text,
  phone        text,
  account_type text,                 -- user | broker | office | developer
  provider     text,                 -- email | google | ...
  method       text,                 -- password | otp
  country      text,                 -- رمز الدولة ISO من Cloudflare (مثل AE)
  tz           text,                 -- المنطقة الزمنية للجهاز (مثل Asia/Dubai)
  platform     text,                 -- web | pwa | android | ios | app
  device       text,                 -- mobile | tablet | desktop
  os           text,
  lang         text,
  page         text,                 -- الصفحة التي سُجّل منها
  source       text,                 -- مصدر أول زيارة (utm_source أو الموقع المحيل)
  confirmed_at timestamptz,          -- وقت تفعيل البريد
  seen         boolean not null default false
);
create index if not exists aq_signups_created on public.aq_signups (created_at desc);
create index if not exists aq_signups_unseen on public.aq_signups (seen) where not seen;

alter table public.aq_signups enable row level security;
drop policy if exists aq_signups_admin_read on public.aq_signups;
create policy aq_signups_admin_read on public.aq_signups for select to authenticated using (public.is_app_admin());
drop policy if exists aq_signups_admin_update on public.aq_signups;
create policy aq_signups_admin_update on public.aq_signups for update to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
revoke all on public.aq_signups from anon;
grant select, update (seen) on public.aq_signups to authenticated;

-- التنبيه الفوري داخل لوحة التحكم (Realtime) — يتجاهل الخطأ إن كان الجدول مضافًا من قبل
do $$ begin
  alter publication supabase_realtime add table public.aq_signups;
exception when others then null; end $$;

-- ---------- تسجيل المستخدم الجديد + إرسال البريد ----------
create or replace function public.aq_on_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  m      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  s      jsonb := coalesce(new.raw_user_meta_data->'signup', '{}'::jsonb);
  v_src  text;
  v_row  public.aq_signups;
  v_secret text;
begin
  -- مصدر أول زيارة لهذا الجهاز من إحصاء الزيارات (إن وُجد)
  begin
    if coalesce(s->>'vid', '') <> '' then
      select nullif(src, '') into v_src from public.aq_visits
       where vid = s->>'vid' and coalesce(src, '') <> '' order by started_at asc limit 1;
    end if;
  exception when others then v_src := null; end;

  insert into public.aq_signups (user_id, created_at, email, full_name, phone, account_type, provider, method,
                                 country, tz, platform, device, os, lang, page, source, confirmed_at)
  values (
    new.id, coalesce(new.created_at, now()), new.email,
    nullif(left(m->>'full_name', 120), ''),
    nullif(left(m->>'phone', 40), ''),
    coalesce(nullif(m->>'account_type', ''), 'user'),
    coalesce(new.raw_app_meta_data->>'provider', 'email'),
    nullif(left(s->>'method', 20), ''),
    nullif(upper(left(s->>'country', 2)), ''),
    nullif(left(s->>'tz', 60), ''),
    nullif(left(s->>'platform', 12), ''),
    nullif(left(s->>'device', 12), ''),
    nullif(left(s->>'os', 20), ''),
    nullif(left(s->>'lang', 10), ''),
    nullif(left(s->>'page', 120), ''),
    v_src,
    new.email_confirmed_at
  )
  on conflict (user_id) do nothing
  returning * into v_row;

  if v_row.user_id is null then return new; end if;

  select value into v_secret from public.app_private_settings where key = 'notify_secret';
  if v_secret is not null then
    perform net.http_post(
      url     := 'https://mejkpckkdbmczzypzkkr.supabase.co/functions/v1/notify-admin',
      body    := jsonb_build_object('table', 'new_user', 'record', to_jsonb(v_row)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret)
    );
  end if;
  return new;
exception when others then
  return new;                                   -- لا يمنع إنشاء الحساب أبدًا
end;
$$;

drop trigger if exists aq_new_user_alert on auth.users;
create trigger aq_new_user_alert
  after insert on auth.users
  for each row execute function public.aq_on_new_user();

-- ---------- تحديث وقت تفعيل البريد ----------
create or replace function public.aq_on_user_confirmed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.email_confirmed_at is not null and old.email_confirmed_at is distinct from new.email_confirmed_at then
    update public.aq_signups set confirmed_at = new.email_confirmed_at where user_id = new.id;
  end if;
  return new;
exception when others then
  return new;
end;
$$;

drop trigger if exists aq_user_confirmed on auth.users;
create trigger aq_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row execute function public.aq_on_user_confirmed();

-- ---------- الحسابات السابقة (بلا تنبيه، ومعلّمة كمقروءة) ----------
insert into public.aq_signups (user_id, created_at, email, full_name, phone, account_type, provider, confirmed_at, seen)
select u.id, u.created_at, u.email,
       nullif(u.raw_user_meta_data->>'full_name', ''), nullif(u.raw_user_meta_data->>'phone', ''),
       coalesce(nullif(u.raw_user_meta_data->>'account_type', ''), 'user'),
       coalesce(u.raw_app_meta_data->>'provider', 'email'), u.email_confirmed_at, true
  from auth.users u
on conflict (user_id) do nothing;

-- للتأكد: عدد الحسابات المسجّلة في الجدول
select count(*) as signups from public.aq_signups;
