-- Postcards: community ratings (Phase 2 spec §6, SPEC.md §5.5, ADR 0036).
-- Everyone's ratings for a country become one average per category. Rows stay private (RLS on
-- public.ratings is unchanged): this function reads them as its owner and returns only
-- category, average and the number of raters, never who gave what.
--
-- Counted: a signed-in account (rows exist only for accounts) at least 7 days old, which marks the
-- country visited or lived now, whose rating is not deleted. Left out of every average:
--   * an account that gives one score to everything (at least 5 scores, all the same);
--   * an account that rated many countries within minutes (15 or more within 10 minutes, by the
--     ratings' own updated_at, so a first sign-in that uploads old ratings at once is not a burst).
-- A category is returned only with at least 20 raters; the average is a trimmed mean that drops
-- the top and bottom 10%.
-- Safe to run more than once.

create or replace function public.community_ratings (p_country text)
returns table (category text, average numeric, raters int)
language sql
stable
security definer
set search_path = ''
as $$
  with
  min_age as (select now() - interval '7 days' as cutoff),
  -- Every score of every rating, one row each, only 1–5 numbers.
  all_scores as (
    select r.user_id, r.country_code, s.key as category, (s.value)::int as score
      from public.ratings r
      cross join lateral jsonb_each(r.scores) s
     where r.deleted_at is null
       and jsonb_typeof(s.value) = 'number'
       and (s.value)::numeric in (1, 2, 3, 4, 5)
  ),
  one_score_for_all as (
    select user_id from all_scores
     group by user_id
    having count(*) >= 5 and count(distinct score) = 1
  ),
  bursts as (
    select distinct a.user_id
      from public.ratings a
      join public.ratings b
        on b.user_id = a.user_id
       and b.deleted_at is null
       and b.updated_at >= a.updated_at
       and b.updated_at < a.updated_at + interval '10 minutes'
     where a.deleted_at is null
     group by a.user_id, a.country_code
    having count(*) >= 15
  ),
  counted as (
    select s.category, s.score
      from all_scores s
      join public.profiles p on p.id = s.user_id
      join public.country_marks m
        on m.user_id = s.user_id
       and m.country_code = s.country_code
       and m.deleted_at is null
       and m.status in ('visited', 'lived')
     where s.country_code = p_country
       and p.created_at <= (select cutoff from min_age)
       and s.category in (
         'shopping', 'nature', 'food', 'culture', 'budget', 'transport', 'kids', 'cleanliness',
         'safety'
       )
       and s.user_id not in (select user_id from one_score_for_all)
       and s.user_id not in (select user_id from bursts)
  ),
  ranked as (
    select category, score,
           row_number() over (partition by category order by score) as rn,
           count(*) over (partition by category) as n
      from counted
  )
  select category,
         round(avg(score) filter (where rn > floor(n * 0.1) and rn <= n - floor(n * 0.1)), 1),
         n::int
    from ranked
   group by category, n
  having n >= 20
   order by category
$$;

revoke all on function public.community_ratings (text) from public;
grant execute on function public.community_ratings (text) to anon, authenticated;
