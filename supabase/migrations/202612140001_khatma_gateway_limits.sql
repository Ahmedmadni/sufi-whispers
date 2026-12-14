create table khatma_private.gateway_limits (
 identity_hash text not null check (identity_hash ~ '^[0-9a-f]{64}$'),
 bucket bigint not null,
 hits integer not null check (hits between 1 and 60),
 primary key(identity_hash,bucket)
);
alter table khatma_private.gateway_limits enable row level security;
create function public.khatma_gateway_allow(p_identity_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare b bigint := floor(extract(epoch from clock_timestamp())/60); accepted integer;
begin
 if p_identity_hash is null or p_identity_hash !~ '^[0-9a-f]{64}$' then return false; end if;
 insert into khatma_private.gateway_limits as g(identity_hash,bucket,hits)
 values(p_identity_hash,b,1)
 on conflict(identity_hash,bucket) do update set hits=g.hits+1 where g.hits<60
 returning hits into accepted;
 return accepted is not null;
end $$;
revoke all on function public.khatma_gateway_allow(text) from public,anon,authenticated;
-- Production service_role grant is applied separately during gateway cutover.
select cron.schedule('rihab-khatma-limit-cleanup','* * * * *',$job$delete from khatma_private.gateway_limits where bucket < floor(extract(epoch from clock_timestamp())/60)-1$job$);
