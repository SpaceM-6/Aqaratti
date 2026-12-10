-- المصاريف الإضافية للإعلان: رسوم الخدمة للمبنى (درهم لكل قدم² سنويًا)، رسوم موقف السيارة السنوية، والتبريد المشمول
alter table public.properties add column if not exists service_charge_psf numeric check (service_charge_psf is null or (service_charge_psf >= 0 and service_charge_psf <= 200));
alter table public.properties add column if not exists parking_fee numeric check (parking_fee is null or parking_fee >= 0);
alter table public.properties add column if not exists chiller_included boolean;
select 'ok' as done;
