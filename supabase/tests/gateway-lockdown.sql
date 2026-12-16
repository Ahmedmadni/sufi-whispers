begin;
do $$
declare f record;
begin
 for f in select p.oid,p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('khatma_create','khatma_list','khatma_claim','khatma_complete','khatma_comment','khatma_report','khatma_mine','khatma_gateway_allow','khatma_create_once') loop
  if has_function_privilege('anon',f.oid,'EXECUTE') or has_function_privilege('authenticated',f.oid,'EXECUTE') or not has_function_privilege('service_role',f.oid,'EXECUTE') then
   raise exception 'Incorrect gateway permissions: %',f.proname;
  end if;
 end loop;
 if (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname in ('khatma_create','khatma_list','khatma_claim','khatma_complete','khatma_comment','khatma_report','khatma_mine','khatma_gateway_allow','khatma_create_once')) <> 9 then raise exception 'Missing gateway functions'; end if;
end $$;
set local role service_role;
select public.khatma_list(null);
select public.khatma_create_once('Gateway test','Service-only creation',array[1,2,3],gen_random_uuid(),gen_random_uuid());
do $$ begin
 if not public.khatma_gateway_allow(repeat('a',64)) then raise exception 'Gateway limiter denied fresh identity'; end if;
end $$;
rollback;
