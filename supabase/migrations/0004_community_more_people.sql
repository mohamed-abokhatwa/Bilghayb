-- Community numbers for everyone, and extra people to pray for after today's person.
-- Only totals leave the database; no user, author or prayer row is ever exposed.

create or replace function public.community_stats()
returns json language sql stable security definer set search_path = public as $$
  select json_build_object(
    'members', (select count(*) from profiles),
    'countries', (select count(distinct country) from profiles where country <> 'XX'),
    'topCountries', coalesce((
      select json_agg(json_build_object('code', country, 'n', n) order by n desc, country)
      from (
        select country, count(*) as n from profiles where country <> 'XX'
        group by country order by n desc, country limit 12
      ) t
    ), '[]'::json),
    'duasTotal', (select coalesce(sum(prayers_made), 0) from profiles),
    'duasToday', (select count(*) from prayers where created_at > now() - interval '24 hours'),
    'prayingToday', (select count(distinct user_id) from prayers where created_at > now() - interval '24 hours'),
    'answered', (select count(*) from needs where status = 'answered' and hidden = false),
    'waiting', (select count(*) from needs where status = 'open' and hidden = false and kind = 'need'
                  and created_at > now() - interval '60 days')
  );
$$;
revoke all on function public.community_stats() from public, anon;
grant execute on function public.community_stats() to authenticated;

-- Open needs the caller can still pray for: not their own, not prayed yet, not blocked,
-- not today's person. Same order as the daily pick: reader's language, then least prayed.
create or replace function public.more_people(p_limit int default 3)
returns table (need_id uuid)
language sql stable security definer set search_path = public as $$
  select n.id
  from needs n
  where auth.uid() is not null
    and n.kind = 'need' and n.status = 'open' and n.hidden = false
    and n.author_id <> auth.uid()
    and n.created_at > now() - interval '60 days'
    and not exists (select 1 from prayers p where p.need_id = n.id and p.user_id = auth.uid())
    and not exists (select 1 from blocks b where b.user_id = auth.uid() and b.blocked_author = n.author_id)
    and not exists (select 1 from assignments a
                    where a.user_id = auth.uid() and a.day = user_today(auth.uid()) and a.need_id = n.id)
  order by (n.lang = (select locale from profiles where id = auth.uid())) desc,
           n.prayed_count asc, n.created_at desc
  limit least(greatest(coalesce(p_limit, 3), 1), 10);
$$;
revoke all on function public.more_people(int) from public, anon;
grant execute on function public.more_people(int) to authenticated;
