alter table khatma_private.requests add column initial_parts integer[];
create or replace function public.khatma_create(p_name text,p_reason text,p_parts integer[],p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
 if p_token is null or p_parts is null or cardinality(p_parts) not between 3 and 30
 or (select count(distinct x) from unnest(p_parts) x) <> cardinality(p_parts)
 or exists(select 1 from unnest(p_parts) x where x is null or x not between 1 and 30)
 then raise exception 'Choose at least three distinct parts'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token::text, 0));
 -- Identical submissions within a short retry window return the existing request.
 select r.id into rid from khatma_private.requests r
 where r.owner_token=p_token and r.expires_at>now()
 and r.created_at>now()-interval '60 seconds'
 and r.name=trim(p_name) and r.reason=trim(p_reason)
 and r.initial_parts=(select array_agg(x order by x) from unnest(p_parts) x)
 order by r.created_at desc limit 1;
 if found then return rid; end if;
 if (select count(*) from khatma_private.requests where owner_token=p_token and expires_at>now())>=3 then raise exception 'Active request limit'; end if;
 insert into khatma_private.requests(name,reason,owner_token,initial_parts) values(trim(p_name),trim(p_reason),p_token,(select array_agg(x order by x) from unnest(p_parts) x)) returning id into rid;
 insert into khatma_private.parts(request_id,part,token,name) select rid,x,p_token,trim(p_name) from unnest(p_parts) x;
 return rid;
end $$;
