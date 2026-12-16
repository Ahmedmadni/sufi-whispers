-- Preserve privacy, authorization, single ownership and completion on replay.
begin;
do $$
declare owner_id uuid:=gen_random_uuid(); reader_id uuid:=gen_random_uuid(); stranger uuid:=gen_random_uuid();
 rid uuid; rejected boolean; completed_row tid;
begin
 rid:=public.khatma_create('Owner','Replay parts',array[1,2,3],owner_id);
 perform public.khatma_claim(rid,4,'Reader',reader_id);
 perform public.khatma_claim(rid,4,'Changed display name',reader_id);
 if (select count(*) from khatma_private.parts where request_id=rid and part=4 and token=reader_id and name='Reader' and not completed)<>1 then raise exception 'Claim replay altered reservation'; end if;
 rejected:=false;
 begin
  perform public.khatma_claim(rid,4,'Stranger',stranger);
 exception when unique_violation then
  if SQLERRM<>'Part already claimed' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Conflicting claim accepted'; end if;
 rejected:=false;
 begin
  perform public.khatma_complete(rid,4,stranger);
 exception when insufficient_privilege then
  if SQLERRM<>'Part not owned' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Foreign completion accepted'; end if;
 rejected:=false;
 begin
  perform public.khatma_complete(rid,5,reader_id);
 exception when insufficient_privilege then rejected:=true;
 end;
 if not rejected then raise exception 'Unclaimed completion accepted'; end if;
 perform public.khatma_complete(rid,4,reader_id);
 select ctid into completed_row from khatma_private.parts where request_id=rid and part=4 and completed;
 if not found then raise exception 'Completion missing'; end if;
 perform public.khatma_complete(rid,4,reader_id);
 perform public.khatma_claim(rid,4,'Reader',reader_id);
 if not exists(select 1 from khatma_private.parts where request_id=rid and part=4 and completed and token=reader_id and ctid=completed_row) then raise exception 'Replay modified completed reservation'; end if;
 -- Even an otherwise valid replay must fail once the deadline is reached.
 update khatma_private.requests set expires_at=now()-interval '1 second' where id=rid;
 rejected:=false;
 begin
  perform public.khatma_claim(rid,4,'Reader',reader_id);
 exception when raise_exception then
  if SQLERRM<>'Expired request' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Expired claim replay accepted'; end if;
 rejected:=false;
 begin
  perform public.khatma_complete(rid,4,reader_id);
 exception when raise_exception then
  if SQLERRM<>'Expired request' then raise; end if;
  rejected:=true;
 end;
 if not rejected then raise exception 'Expired completion replay accepted'; end if;
 if public.khatma_list(rid)::text<>'[]' then raise exception 'Expired request exposed'; end if;
end $$;
rollback;
