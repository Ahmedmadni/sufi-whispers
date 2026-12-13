-- Collective Quran reading: anonymous capability tokens, never exposed in public reads.
create schema if not exists khatma_private;
create table khatma_private.requests (
 id uuid primary key default gen_random_uuid(),
 owner_token uuid not null,
 name text not null check (char_length(name) between 1 and 80),
 reason text not null check (char_length(reason) between 1 and 300),
 created_at timestamptz not null default now(),
 expires_at timestamptz not null default (now() + interval '7 days')
);
create table khatma_private.parts (
 request_id uuid references khatma_private.requests on delete cascade,
 part integer check (part between 1 and 30),
 token uuid not null,
 name text not null check (char_length(name) between 1 and 80),
 completed boolean not null default false,
 primary key(request_id,part)
);
create table khatma_private.comments (
 id uuid primary key default gen_random_uuid(),
 request_id uuid not null references khatma_private.requests on delete cascade,
 name text not null check (char_length(name) between 1 and 80),
 body text not null check (char_length(body) between 1 and 500),
 created_at timestamptz not null default now()
);
revoke all on schema khatma_private from public, anon, authenticated;
alter table khatma_private.requests enable row level security;
alter table khatma_private.parts enable row level security;
alter table khatma_private.comments enable row level security;
create function public.khatma_create(p_name text,p_reason text,p_parts integer[],p_token uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
 if p_token is null or p_parts is null or cardinality(p_parts) not between 3 and 30
 or (select count(distinct x) from unnest(p_parts) x) <> cardinality(p_parts)
 or exists(select 1 from unnest(p_parts) x where x is null or x not between 1 and 30)
 then raise exception 'Choose at least three distinct parts'; end if;
 insert into khatma_private.requests(name,reason,owner_token) values(trim(p_name),trim(p_reason),p_token) returning id into rid;
 insert into khatma_private.parts(request_id,part,token,name) select rid,x,p_token,trim(p_name) from unnest(p_parts) x;
 return rid;
end $$;
create function public.khatma_list(p_id uuid default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'reason',r.reason,'expires_at',r.expires_at,
 'parts',coalesce((select jsonb_agg(jsonb_build_object('part',p.part,'name',p.name,'completed',p.completed) order by p.part) from khatma_private.parts p where p.request_id=r.id),'[]'::jsonb),
 'comments',coalesce((select jsonb_agg(jsonb_build_object('name',c.name,'body',c.body,'created_at',c.created_at) order by c.created_at) from khatma_private.comments c where c.request_id=r.id),'[]'::jsonb)) order by r.created_at desc),'[]'::jsonb)
 from khatma_private.requests r where r.expires_at>now() and (p_id is null or r.id=p_id);
$$;
create function public.khatma_claim(p_id uuid,p_part integer,p_name text,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform 1 from khatma_private.requests where id=p_id and expires_at>now() for update;
 if not found then raise exception 'Expired request'; end if;
 insert into khatma_private.parts(request_id,part,name,token) values(p_id,p_part,trim(p_name),p_token);
end $$;
create function public.khatma_complete(p_id uuid,p_part integer,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
 update khatma_private.parts p set completed=true where p.request_id=p_id and p.part=p_part and p.token=p_token
 and exists(select 1 from khatma_private.requests r where r.id=p_id and r.expires_at>now());
 if not found then raise exception 'Not authorized or expired'; end if;
end $$;
create function public.khatma_comment(p_id uuid,p_name text,p_body text,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform 1 from khatma_private.requests where id=p_id and expires_at>now() for update;
 if not found or not exists(select 1 from khatma_private.parts where request_id=p_id and token=p_token) then raise exception 'Participation required'; end if;
 if (select count(*) from khatma_private.comments where request_id=p_id)>=200 then raise exception 'Comment limit'; end if;
 insert into khatma_private.comments(request_id,name,body) values(p_id,trim(p_name),trim(p_body));
end $$;
revoke all on function public.khatma_create(text,text,integer[],uuid),public.khatma_list(uuid),public.khatma_claim(uuid,integer,text,uuid),public.khatma_complete(uuid,integer,uuid),public.khatma_comment(uuid,text,text,uuid) from public;
grant execute on function public.khatma_create(text,text,integer[],uuid),public.khatma_list(uuid),public.khatma_claim(uuid,integer,text,uuid),public.khatma_complete(uuid,integer,uuid),public.khatma_comment(uuid,text,text,uuid) to anon,authenticated;
-- Requires pg_cron enabled on the Supabase project. Expired data is inaccessible immediately.
create extension if not exists pg_cron;
select cron.schedule('rihab-khatma-expiry','* * * * *',$job$delete from khatma_private.requests where expires_at<=now()$job$);
