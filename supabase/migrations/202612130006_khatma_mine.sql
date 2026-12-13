create function public.khatma_mine(p_token uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
 select jsonb_build_object(
 'owned',coalesce((select jsonb_agg(r.id) from khatma_private.requests r where r.owner_token=p_token and r.expires_at>now()),'[]'::jsonb),
 'parts',coalesce((select jsonb_object_agg(q.request_id,q.parts) from (
 select p.request_id,jsonb_agg(p.part order by p.part) as parts
 from khatma_private.parts p join khatma_private.requests r on r.id=p.request_id
 where p.token=p_token and r.expires_at>now() group by p.request_id
 ) q),'{}'::jsonb));
$$;
revoke all on function public.khatma_mine(uuid) from public;
grant execute on function public.khatma_mine(uuid) to anon,authenticated;
