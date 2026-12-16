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
rollback;
