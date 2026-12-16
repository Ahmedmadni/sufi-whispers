-- Apply only after deploying and verifying a trusted rate-limited gateway.
-- Not an automatic migration: current clients still use public RPC.
begin;
revoke execute on function public.khatma_create(text,text,integer[],uuid),
 public.khatma_list(uuid), public.khatma_claim(uuid,integer,text,uuid),
 public.khatma_complete(uuid,integer,uuid), public.khatma_comment(uuid,text,text,uuid),
 public.khatma_report(uuid,uuid,uuid), public.khatma_mine(uuid),
 public.khatma_create_once(text,text,integer[],uuid,uuid)
 from public, anon, authenticated;
grant execute on function public.khatma_create(text,text,integer[],uuid),
 public.khatma_list(uuid), public.khatma_claim(uuid,integer,text,uuid),
 public.khatma_complete(uuid,integer,uuid), public.khatma_comment(uuid,text,text,uuid),
 public.khatma_report(uuid,uuid,uuid), public.khatma_mine(uuid),
 public.khatma_create_once(text,text,integer[],uuid,uuid)
 to service_role;
commit;
