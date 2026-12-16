-- Preserve RPC signatures, security definer search paths and existing grants.
-- All part mutations serialize on the parent request; expiry is checked after
-- acquiring the lock, so a caller queued across expiry cannot modify the request.
create or replace function public.khatma_claim(p_id uuid,p_part integer,p_name text,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare deadline timestamptz; existing_token uuid;
begin
 if p_id is null or p_token is null or p_part is null or p_part not between 1 and 30
 or p_name is null or char_length(trim(p_name)) not between 1 and 80 then
  raise exception using errcode='22023', message='Invalid claim';
 end if;
 select r.expires_at into deadline from khatma_private.requests r where r.id=p_id for update;
 if not found or deadline<=clock_timestamp() then raise exception 'Expired request'; end if;
 select p.token into existing_token from khatma_private.parts p where p.request_id=p_id and p.part=p_part;
 if found then
  if existing_token=p_token then return; end if;
  raise exception using errcode='23505', message='Part already claimed';
 end if;
 insert into khatma_private.parts(request_id,part,name,token) values(p_id,p_part,trim(p_name),p_token);
end $$;

create or replace function public.khatma_complete(p_id uuid,p_part integer,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare deadline timestamptz; already_completed boolean;
begin
 if p_id is null or p_token is null or p_part is null or p_part not between 1 and 30 then
  raise exception using errcode='22023', message='Invalid completion';
 end if;
 select r.expires_at into deadline from khatma_private.requests r where r.id=p_id for update;
 if not found or deadline<=clock_timestamp() then raise exception 'Expired request'; end if;
 select p.completed into already_completed from khatma_private.parts p
 where p.request_id=p_id and p.part=p_part and p.token=p_token;
 if not found then raise exception using errcode='42501', message='Part not owned'; end if;
 if already_completed then return; end if;
 update khatma_private.parts p set completed=true
 where p.request_id=p_id and p.part=p_part and p.token=p_token;
end $$;
