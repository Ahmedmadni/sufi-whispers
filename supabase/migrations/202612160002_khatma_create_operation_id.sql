-- Explicit operation identity for a future gateway/client rollout.
-- The old RPC remains unchanged for already-installed clients.
begin;
alter table khatma_private.requests add column client_operation_id uuid;
create unique index khatma_owner_operation_idx
 on khatma_private.requests(owner_token,client_operation_id)
 where client_operation_id is not null;

create function public.khatma_create_once(p_name text,p_reason text,p_parts integer[],p_token uuid,p_operation_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare existing_request record; rid uuid; canonical_parts integer[];
begin
 if p_token is null or p_operation_id is null or p_parts is null or cardinality(p_parts) not between 3 and 30
 or (select count(distinct x) from unnest(p_parts) x) <> cardinality(p_parts)
 or exists(select 1 from unnest(p_parts) x where x is null or x not between 1 and 30)
 or p_name is null or char_length(trim(p_name)) not between 1 and 80
 or p_reason is null or char_length(trim(p_reason)) not between 1 and 300
 then raise exception using errcode='22023', message='Invalid create operation'; end if;

 select array_agg(x order by x) into canonical_parts from unnest(p_parts) x;
 -- Shares the existing per-capability lock and quota with legacy creation.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_token::text, 0));
 select r.id,r.name,r.reason,r.initial_parts,r.expires_at into existing_request
 from khatma_private.requests r
 where r.owner_token=p_token and r.client_operation_id=p_operation_id for update;
 if found then
  if existing_request.expires_at<=clock_timestamp() then raise exception 'Expired request'; end if;
  if existing_request.name is distinct from trim(p_name)
   or existing_request.reason is distinct from trim(p_reason)
   or existing_request.initial_parts is distinct from canonical_parts
  then raise exception using errcode='22023',message='Operation payload mismatch'; end if;
  return existing_request.id;
 end if;
 if (select count(*) from khatma_private.requests where owner_token=p_token and expires_at>clock_timestamp())>=3
 then raise exception 'Active request limit'; end if;
 insert into khatma_private.requests(name,reason,owner_token,initial_parts,client_operation_id)
 values(trim(p_name),trim(p_reason),p_token,canonical_parts,p_operation_id) returning id into rid;
 insert into khatma_private.parts(request_id,part,token,name)
 select rid,x,p_token,trim(p_name) from unnest(canonical_parts) x;
 return rid;
end $$;
-- No direct client access. Grant only in the trusted gateway deployment step.
revoke all on function public.khatma_create_once(text,text,integer[],uuid,uuid) from public,anon,authenticated;
commit;
