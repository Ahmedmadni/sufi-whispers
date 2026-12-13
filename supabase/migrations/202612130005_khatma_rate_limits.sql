-- Capability-based limits are a first layer, not a substitute for gateway abuse controls.
alter table khatma_private.comments add column author_token uuid;
create index khatma_owner_token_idx on khatma_private.requests(owner_token);
create index khatma_comment_author_idx on khatma_private.comments(request_id,author_token,created_at);
create or replace function public.khatma_create(p_name text,p_reason text,p_parts integer[],p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
 if p_token is null or p_parts is null or cardinality(p_parts) not between 3 and 30
 or (select count(distinct x) from unnest(p_parts) x) <> cardinality(p_parts)
 or exists(select 1 from unnest(p_parts) x where x is null or x not between 1 and 30)
 then raise exception 'Choose at least three distinct parts'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token::text, 0));
 if (select count(*) from khatma_private.requests where owner_token=p_token and expires_at>now())>=3 then raise exception 'Active request limit'; end if;
 insert into khatma_private.requests(name,reason,owner_token) values(trim(p_name),trim(p_reason),p_token) returning id into rid;
 insert into khatma_private.parts(request_id,part,token,name) select rid,x,p_token,trim(p_name) from unnest(p_parts) x;
 return rid;
end $$;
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
 if exists(select 1 from khatma_private.comments where request_id=p_id and author_token=p_token and created_at>now()-interval '15 seconds') then raise exception 'Comment cooldown'; end if;
 insert into khatma_private.comments(request_id,name,body,author_token) values(p_id,participant_name,trim(p_body),p_token);
end $$;
