alter table khatma_private.comments add column hidden_at timestamptz;
create or replace function public.khatma_list(p_id uuid default null)
returns jsonb language sql stable security definer set search_path = '' as $$
 select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'reason',r.reason,'expires_at',r.expires_at,
 'parts',coalesce((select jsonb_agg(jsonb_build_object('part',p.part,'name',p.name,'completed',p.completed) order by p.part) from khatma_private.parts p where p.request_id=r.id),'[]'::jsonb),
 'comments',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'body',c.body,'created_at',c.created_at) order by c.created_at) from khatma_private.comments c where c.request_id=r.id and c.hidden_at is null),'[]'::jsonb)) order by r.created_at desc),'[]'::jsonb)
 from khatma_private.requests r where r.expires_at>now() and (p_id is null or r.id=p_id);
$$;
create view khatma_private.moderation_queue as
 select c.id, c.request_id, c.name, c.body, c.created_at, c.hidden_at, count(*) as report_count
 from khatma_private.comments c join khatma_private.reports r on r.comment_id=c.id
 join khatma_private.requests k on k.id=c.request_id
 where k.expires_at>now()
 group by c.id;
revoke all on khatma_private.moderation_queue from public,anon,authenticated;
-- Only trusted database administrators may review or hide comments.
