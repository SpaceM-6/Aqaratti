-- ============================================================================
-- مراقبة أخطاء الموقع والتطبيق (ديسمبر 2026)
--   • كل خطأ JavaScript يقع عند زائر يُسجَّل مرة واحدة لكل «بصمة» في اليوم مع عدّاد للتكرار
--     (الدالة aq_log_client_error — لا يكتب الزائر في الجدول مباشرة، ولا يُخزَّن أي بيانات شخصية).
--   • أول ظهور لخطأ جديد في اليوم يرسل بريدًا للإدارة (حد أقصى 10 رسائل يوميًا) عبر notify-admin.
--   • يظهر في لوحة التحكم ← «أخطاء الموقع».
-- يُنفَّذ مرة واحدة من Supabase → SQL Editor (آمن لو أُعيد تشغيله).
-- ============================================================================
create table if not exists public.aq_client_errors (
  id         bigint generated always as identity primary key,
  day        date not null default (now() at time zone 'Asia/Dubai')::date,
  sig        text not null,                 -- بصمة الخطأ (الرسالة + الملف + السطر)
  message    text not null,
  source     text,
  line       int,
  page       text,
  platform   text,
  ua         text,
  count      int not null default 1,
  first_at   timestamptz not null default now(),
  last_at    timestamptz not null default now(),
  resolved   boolean not null default false,
  unique (day, sig)
);
create index if not exists aq_client_errors_day on public.aq_client_errors (day desc, count desc);

alter table public.aq_client_errors enable row level security;
drop policy if exists aq_client_errors_admin on public.aq_client_errors;
create policy aq_client_errors_admin on public.aq_client_errors for all to authenticated
  using (public.is_app_admin()) with check (public.is_app_admin());
revoke all on public.aq_client_errors from anon;
grant select, update, delete on public.aq_client_errors to authenticated;

create or replace function public.aq_log_client_error(p_message text, p_source text default null, p_line int default null,
                                                      p_page text default null, p_platform text default null, p_ua text default null)
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_msg  text := left(coalesce(p_message, ''), 400);
  v_src  text := left(coalesce(p_source, ''), 200);
  v_sig  text;
  v_row  public.aq_client_errors;
  v_today_new int;
  v_secret text;
begin
  if length(v_msg) < 3 then return; end if;
  v_sig := md5(regexp_replace(v_msg, '\d+', '#', 'g') || '|' || regexp_replace(v_src, '\?.*$', '') || '|' || coalesce(p_line, 0));
  -- حماية من الإغراق: بعد 500 خطأ مختلف في اليوم نكتفي بزيادة عدّاد الأخطاء المعروفة
  if (select count(*) from public.aq_client_errors where day = (now() at time zone 'Asia/Dubai')::date) >= 500 then
    update public.aq_client_errors set count = count + 1, last_at = now()
     where day = (now() at time zone 'Asia/Dubai')::date and sig = v_sig;
    return;
  end if;
  insert into public.aq_client_errors (sig, message, source, line, page, platform, ua)
  values (v_sig, v_msg, nullif(v_src, ''), p_line, left(p_page, 200), left(p_platform, 12), left(p_ua, 200))
  on conflict (day, sig) do update set count = public.aq_client_errors.count + 1, last_at = now()
  returning * into v_row;

  -- أول ظهور اليوم ← بريد للإدارة (بحد أقصى 10 أخطاء جديدة يوميًا)
  if v_row.count = 1 then
    select count(*) into v_today_new from public.aq_client_errors where day = v_row.day;
    if v_today_new <= 10 then
      select value into v_secret from public.app_private_settings where key = 'notify_secret';
      if v_secret is not null then
        perform net.http_post(
          url     := 'https://mejkpckkdbmczzypzkkr.supabase.co/functions/v1/notify-admin',
          body    := jsonb_build_object('table', 'site_error', 'record', to_jsonb(v_row)),
          headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret));
      end if;
    end if;
  end if;
exception when others then
  return;
end;
$$;
revoke all on function public.aq_log_client_error(text, text, int, text, text, text) from public;
grant execute on function public.aq_log_client_error(text, text, int, text, text, text) to anon, authenticated;

-- حذف السجلات الأقدم من 60 يومًا كل يوم
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('aq-client-errors-cleanup') where exists (select 1 from cron.job where jobname = 'aq-client-errors-cleanup');
  perform cron.schedule('aq-client-errors-cleanup', '25 4 * * *', $c$delete from public.aq_client_errors where day < current_date - 60$c$);
exception when others then raise notice 'pg_cron غير متاح: %', sqlerrm; end $$;

select count(*) as errors_rows from public.aq_client_errors;
