-- Keep the existing RPC signature for compatibility; never trust the submitted display name.
alter table khatma_private.requests alter column expires_at set default (now() + interval '168 hours');
create index khatma_requests_expiry_idx on khatma_private.requests(expires_at);
create index khatma_comments_request_idx on khatma_private.comments(request_id);
create or replace function public.khatma_comment(p_id uuid,p_name text,p_body text,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare participant_name text;
begin
 perform 1 from khatma_private.requests where id=p_id and expires_at>now() for update;
 if not found then raise exception 'Expired request'; end if;
 select name into participant_name from khatma_private.parts
 where request_id=p_id and token=p_token order by part limit 1;
 if not found then raise exception 'Participation required'; end if;
 if (select count(*) from khatma_private.comments where request_id=p_id)>=200 then raise exception 'Comment limit'; end if;
 insert into khatma_private.comments(request_id,name,body) values(p_id,participant_name,trim(p_body));
end $$;
revoke all on function public.khatma_comment(uuid,text,text,uuid) from public;
grant execute on function public.khatma_comment(uuid,text,text,uuid) to anon,authenticated;
