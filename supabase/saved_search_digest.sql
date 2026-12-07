-- ============================================================================
-- تنبيهات البحث المحفوظ (ديسمبر 2026)
--   ١) مطابقة أدق: الحد الأدنى للسعر، والمنطقة أو المبنى، وعدد الغرف، ونوع الوحدة (من صفحة العقارات وفلاترها)
--      إلى جانب ما كان: بيع/إيجار، المدينة، الحد الأعلى للسعر، الكلمة.
--   ٢) بريد يومي بالعقارات المطابقة الجديدة عبر الدالة السحابية user-digest (عمود emailed_at يمنع التكرار).
-- يعتمد على: engagement.sql (saved_searches و user_notifications)، و notify_triggers.sql (app_private_settings)، و pg_net و pg_cron.
-- يُنفَّذ مرة واحدة من Supabase → SQL Editor (آمن لو أُعيد تشغيله).
-- ============================================================================
alter table public.user_notifications add column if not exists emailed_at timestamptz;

create or replace function public.notify_saved_search_matches()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v   jsonb := to_jsonb(new);
  s   record;
  c   jsonb;
  v_price numeric;
  v_beds  int;
  v_text  text;
begin
  if coalesce(v->>'status', '') <> 'approved' then return new; end if;
  if tg_op = 'UPDATE' and coalesce(to_jsonb(old)->>'status', '') = 'approved' then return new; end if;
  -- الإقامات القصيرة لها صفحتها ولا تطابق بحوث البيع والإيجار
  if coalesce(v->>'rent_period', '') = 'daily' then return new; end if;
  begin v_price := nullif(v->>'price_aed', '')::numeric; exception when others then v_price := null; end;
  begin v_beds := nullif(v->>'bedrooms', '')::int; exception when others then v_beds := null; end;
  v_text := lower(coalesce(v->>'title', '') || ' ' || coalesce(v->>'description', '') || ' ' || coalesce(v->>'area', ''));

  for s in select * from public.saved_searches where notify loop
    c := s.criteria;
    continue when coalesce(c->>'deal', '') in ('sale', 'rent') and coalesce(v->>'deal_type', 'sale') <> c->>'deal';
    continue when coalesce(c->>'city', '') not in ('', 'all') and position(c->>'city' in coalesce(v->>'city', '')) = 0;
    continue when nullif(c->>'max_price', '') is not null and v_price is not null and v_price > (c->>'max_price')::numeric;
    continue when nullif(c->>'min_price', '') is not null and v_price is not null and v_price < (c->>'min_price')::numeric;
    continue when coalesce(c->>'keyword', '') <> '' and position(lower(c->>'keyword') in v_text) = 0;
    continue when coalesce(c->>'place', '') <> '' and position(lower(c->>'place') in v_text) = 0;
    -- الغرف: ["0","2","6+"]
    continue when jsonb_typeof(c->'beds') = 'array' and jsonb_array_length(c->'beds') > 0
      and not exists (select 1 from jsonb_array_elements_text(c->'beds') b
                       where (b = '6+' and coalesce(v_beds, -1) >= 6) or (b ~ '^\d+$' and b::int = coalesce(v_beds, -1)));
    -- نوع الوحدة: ["apartment","villa"] (يُقارن بما حدده المعلن فقط)
    continue when jsonb_typeof(c->'units') = 'array' and jsonb_array_length(c->'units') > 0
      and not (coalesce(v->>'unit_type', '') in (select jsonb_array_elements_text(c->'units')));

    insert into public.user_notifications (user_id, kind, title, body, url)
    values (s.user_id, 'match', 'عقار جديد يطابق بحثك «' || left(s.name, 60) || '»',
            left(coalesce(v->>'title', ''), 160), 'property-details.html?id=sb-' || (v->>'id'));
    update public.saved_searches set last_notified_at = now() where id = s.id;
  end loop;
  return new;
exception when others then
  return new;   -- لا يمنع اعتماد العقار أبدًا
end;
$$;
drop trigger if exists notify_saved_search_matches on public.properties;
create trigger notify_saved_search_matches after insert or update of status on public.properties
  for each row execute function public.notify_saved_search_matches();

-- استدعاء دالة البريد اليومي
create or replace function public.aq_send_match_digest()
returns void
language plpgsql
security definer
set search_path = public, extensions
as $$
declare v_secret text;
begin
  select value into v_secret from public.app_private_settings where key = 'notify_secret';
  if v_secret is null then return; end if;
  perform net.http_post(
    url     := 'https://mejkpckkdbmczzypzkkr.supabase.co/functions/v1/user-digest',
    body    := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-notify-secret', v_secret),
    timeout_milliseconds := 60000
  );
end;
$$;
revoke all on function public.aq_send_match_digest() from public, anon, authenticated;

-- كل يوم الساعة 4 عصرًا بتوقيت الإمارات (12:00 UTC)
do $$ begin
  create extension if not exists pg_cron;
  perform cron.unschedule('aq-match-digest') where exists (select 1 from cron.job where jobname = 'aq-match-digest');
  perform cron.schedule('aq-match-digest', '0 12 * * *', 'select public.aq_send_match_digest()');
exception when others then raise notice 'pg_cron غير متاح: %', sqlerrm; end $$;

select (select count(*) from cron.job where jobname = 'aq-match-digest') as digest_scheduled,
       (select count(*) from public.saved_searches where notify) as active_saved_searches;
