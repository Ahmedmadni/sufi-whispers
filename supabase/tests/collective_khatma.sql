-- Run after all migrations in an isolated test database as administrator.
begin;
do $$
declare rid uuid; t uuid := gen_random_uuid(); other_token uuid := gen_random_uuid(); cid uuid; rejected boolean := false;
begin
 begin
  perform public.khatma_create('test','test',array[1,2],t);
 exception when others then rejected := true;
 end;
 if not rejected then raise exception 'Accepted fewer than three parts'; end if;
 rid := public.khatma_create('owner','test',array[1,2,3],t);
 if (select count(*) from khatma_private.parts where request_id=rid)<>3 then raise exception 'Missing owner parts'; end if;
 rejected := false;
 begin
  perform public.khatma_claim(rid,1,'other',other_token);
 exception when unique_violation then rejected := true;
 end;
 if not rejected then raise exception 'Duplicate claim accepted'; end if;
 perform public.khatma_claim(rid,4,'other',other_token);
 if public.khatma_mine(t)->'owned' <> jsonb_build_array(rid) then raise exception 'Owner recovery failed'; end if;
 if public.khatma_mine(other_token)->'parts'->(rid::text) <> '[4]'::jsonb then raise exception 'Participant recovery failed'; end if;
 if public.khatma_mine(gen_random_uuid()) <> '{"owned":[],"parts":{}}'::jsonb then raise exception 'Foreign participation exposed'; end if;
 perform public.khatma_complete(rid,4,other_token);
 perform public.khatma_comment(rid,'spoof','test comment',other_token);
 select id into cid from khatma_private.comments where request_id=rid and name='other';
 if cid is null then raise exception 'Comment identity not enforced'; end if;
 perform public.khatma_report(rid,cid,t);
 perform public.khatma_report(rid,cid,t);
 if (select count(*) from khatma_private.reports where comment_id=cid)<>1 then raise exception 'Duplicate report'; end if;
 update khatma_private.comments set hidden_at=now() where id=cid;
 if jsonb_array_length(public.khatma_list(rid)->0->'comments')<>0 then raise exception 'Hidden comment exposed'; end if;
 update khatma_private.requests set expires_at=now() where id=rid;
 if public.khatma_mine(t) <> '{"owned":[],"parts":{}}'::jsonb then raise exception 'Expired participation exposed'; end if;
 if public.khatma_list(rid)<>'[]'::jsonb then raise exception 'Expired request exposed'; end if;
 delete from khatma_private.requests where id=rid and expires_at<=now();
 if exists(select 1 from khatma_private.parts where request_id=rid) or exists(select 1 from khatma_private.comments where request_id=rid) or exists(select 1 from khatma_private.reports where comment_id=cid) then raise exception 'Cascade failed'; end if;
end $$;
do $$
declare t uuid := gen_random_uuid(); rid uuid; rejected boolean := false;
begin
 if has_schema_privilege('anon','khatma_private','USAGE') or has_schema_privilege('authenticated','khatma_private','USAGE') then raise exception 'Private schema exposed'; end if;
 rid := public.khatma_create('owner','limit',array[1,2,3],t);
 perform public.khatma_create('owner','limit 2',array[1,2,3],t);
 perform public.khatma_create('owner','limit 3',array[1,2,3],t);
 if public.khatma_create('owner','limit',array[3,2,1],t) is distinct from rid then raise exception 'Replay at limit failed'; end if;
 begin
  perform public.khatma_create('owner','limit 4',array[1,2,3],t);
 exception when raise_exception then
  if SQLERRM <> 'Active request limit' then raise; end if;
  rejected := true;
 end;
 if not rejected then raise exception 'Request limit bypassed'; end if;
 perform public.khatma_comment(rid,'owner','first',t);
 rejected := false;
 begin
  perform public.khatma_comment(rid,'owner','second',t);
 exception when raise_exception then
  if SQLERRM <> 'Comment cooldown' then raise; end if;
  rejected := true;
 end;
 if not rejected then raise exception 'Comment cooldown bypassed'; end if;
 if public.khatma_list(rid)::text like '%'||t::text||'%' then raise exception 'Capability exposed'; end if;
end $$;
set local role anon;
select public.khatma_list(null);
reset role;
do $$
declare h text := repeat('a',64);
begin
 if has_function_privilege('anon','public.khatma_gateway_allow(text)','EXECUTE') or has_function_privilege('authenticated','public.khatma_gateway_allow(text)','EXECUTE') then raise exception 'Limiter exposed'; end if;
 for i in 1..60 loop
  if not public.khatma_gateway_allow(h) then raise exception 'Premature limit'; end if;
 end loop;
 if public.khatma_gateway_allow(h) then raise exception 'Limit bypassed'; end if;
 if public.khatma_gateway_allow('invalid') then raise exception 'Invalid identity accepted'; end if;
end $$;
rollback;
