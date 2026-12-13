create table khatma_private.reports (
 comment_id uuid references khatma_private.comments(id) on delete cascade,
 reporter_token uuid not null,
 created_at timestamptz not null default now(),
 primary key(comment_id,reporter_token)
);
alter table khatma_private.reports enable row level security;
create or replace function public.khatma_list(p_id uuid default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'reason',r.reason,'expires_at',r.expires_at,
 'parts',coalesce((select jsonb_agg(jsonb_build_object('part',p.part,'name',p.name,'completed',p.completed) order by p.part) from khatma_private.parts p where p.request_id=r.id),'[]'::jsonb),
 'comments',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'body',c.body,'created_at',c.created_at) order by c.created_at) from khatma_private.comments c where c.request_id=r.id),'[]'::jsonb)) order by r.created_at desc),'[]'::jsonb)
 from khatma_private.requests r where r.expires_at>now() and (p_id is null or r.id=p_id);
$$;
create function public.khatma_report(p_id uuid,p_comment uuid,p_token uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
 perform 1 from khatma_private.requests where id=p_id and expires_at>now() for update;
 if not found or not exists(select 1 from khatma_private.parts where request_id=p_id and token=p_token) then raise exception 'Participation required'; end if;
 if not exists(select 1 from khatma_private.comments where id=p_comment and request_id=p_id) then raise exception 'Comment not found'; end if;
 insert into khatma_private.reports(comment_id,reporter_token) values(p_comment,p_token) on conflict do nothing;
end $$;
revoke all on function public.khatma_report(uuid,uuid,uuid) from public;
grant execute on function public.khatma_report(uuid,uuid,uuid) to anon,authenticated;
