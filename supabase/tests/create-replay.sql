begin;
do $$
declare t uuid:=gen_random_uuid(); a uuid; b uuid; c uuid;
begin
 a:=public.khatma_create('Test','Replay',array[1,2,3],t);
 b:=public.khatma_create('Test','Replay',array[3,1,2],t);
 if a is distinct from b then raise exception 'Duplicate retry created another request'; end if;
 c:=public.khatma_create('Test','Different',array[1,2,3],t);
 if a=c then raise exception 'Distinct request incorrectly deduplicated'; end if;
 if (select count(*) from khatma_private.requests where owner_token=t)<>2 then raise exception 'Unexpected request count'; end if;
end $$;
do $$
declare t uuid:=gen_random_uuid(); other_token uuid:=gen_random_uuid();
 op uuid:=gen_random_uuid(); next_op uuid:=gen_random_uuid(); a uuid; b uuid; c uuid; rejected boolean:=false;
begin
 if has_function_privilege('anon','public.khatma_create_once(text,text,integer[],uuid,uuid)','EXECUTE')
  or has_function_privilege('authenticated','public.khatma_create_once(text,text,integer[],uuid,uuid)','EXECUTE')
 then raise exception 'Create-once RPC publicly executable'; end if;
 a:=public.khatma_create_once('Test','Operation replay',array[1,2,3],t,op);
 b:=public.khatma_create_once('Test','Operation replay',array[3,1,2],t,op);
 if a is distinct from b then raise exception 'Operation replay created another request'; end if;
 -- Unlike legacy bounded replay, an explicitly different operation can create
 -- a second request with identical content.
 c:=public.khatma_create_once('Test','Operation replay',array[1,2,3],t,next_op);
 if a=c then raise exception 'Distinct operation incorrectly deduplicated'; end if;
 if public.khatma_create_once('Test','Operation replay',array[1,2,3],other_token,op)=a then raise exception 'Operation identity leaked across capabilities'; end if;
 begin
  perform public.khatma_create_once('Test','Changed reason',array[1,2,3],t,op);
 exception when invalid_parameter_value then
  if SQLERRM<>'Operation payload mismatch' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Operation key reused with different payload'; end if;
 perform public.khatma_create_once('Test','Third',array[1,2,3],t,gen_random_uuid());
 if public.khatma_create_once('Test','Operation replay',array[1,2,3],t,op) is distinct from a then raise exception 'Replay at quota failed'; end if;
 rejected:=false;
 begin
  perform public.khatma_create_once('Test','Fourth',array[1,2,3],t,gen_random_uuid());
 exception when raise_exception then
  if SQLERRM<>'Active request limit' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Operation quota bypassed'; end if;
 if (select count(*) from khatma_private.requests where owner_token=t)<>3 then raise exception 'Unexpected request count'; end if;
 if public.khatma_list(a)::text like '%'||op::text||'%' then raise exception 'Operation identity exposed'; end if;
 update khatma_private.requests set expires_at=now()-interval '1 second' where id=a;
 rejected:=false;
 begin
  perform public.khatma_create_once('Test','Operation replay',array[1,2,3],t,op);
 exception when raise_exception then
  if SQLERRM<>'Expired request' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Expired operation replay accepted'; end if;
 delete from khatma_private.requests where id=a;
 if exists(select 1 from khatma_private.requests where owner_token=t and client_operation_id=op) then raise exception 'Operation identity retained after deletion'; end if;
end $$;
rollback;
