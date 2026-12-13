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
 if public.khatma_list(rid)<>'[]'::jsonb then raise exception 'Expired request exposed'; end if;
 delete from khatma_private.requests where id=rid and expires_at<=now();
 if exists(select 1 from khatma_private.parts where request_id=rid) or exists(select 1 from khatma_private.comments where request_id=rid) or exists(select 1 from khatma_private.reports where comment_id=cid) then raise exception 'Cascade failed'; end if;
end $$;
rollback;
