-- V6-03 홈·관리·피드 계약 바꾸기(02-contracts 2026-11-28). 함수만 바꾸고 데이터는 건드리지 않는다.

-- 1) 숨긴 기록(posts.hidden_at)은 피드·홈 구경하기·다른 사람 피드에서 뺀다. 작성자 본인 목록(MY·식물 상세)은 posts를 직접 읽어 남는다
create or replace function public.feed_posts(
  p_sort text default 'latest',
  p_since timestamptz default null,
  p_season uuid default null,
  p_week int default null,
  p_species text default null,
  p_user uuid default null,
  p_after_cheer int default null,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_limit int default 21
) returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.* from public.posts p
  where not p.is_private and p.hidden_at is null
    and (p_since is null or p.created_at >= p_since)
    and (p_season is null or p.seed_season_id = p_season)
    and (p_week is null or ((p.created_at at time zone 'Asia/Seoul')::date
          - (select s.start_date from public.seasons s where s.id = p_season)) between 7 * (p_week - 1) and 7 * p_week - 1)
    and (p_species is null or p.species_label = p_species)
    and (p_user is null or p.user_id = p_user)
    and (p_after_id is null or case when p_sort = 'popular'
          then (p.cheer_count, p.created_at, p.id) < (p_after_cheer, p_after_at, p_after_id)
          else (p.created_at, p.id) < (p_after_at, p_after_id) end)
  order by case when p_sort = 'popular' then p.cheer_count end desc nulls last, p.created_at desc, p.id desc
  limit least(greatest(p_limit, 1), 51)
$$;

-- 내 이웃 "최근 기록"도 숨긴 기록은 세지 않는다
create or replace function public.bookmarked_neighbors(
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_limit int default 21
) returns table (id uuid, nickname text, avatar_path text, last_post_at timestamptz, participating boolean)
language sql stable security definer set search_path = '' as $$
  with b as (
    select p.id, p.nickname, p.avatar_path,
      (select max(po.created_at) from public.posts po
        where po.user_id = p.id and po.is_private = false and po.hidden_at is null) as last_post_at
    from public.neighbor_bookmarks nb
    join public.profiles p on p.id = nb.target_id
    where nb.user_id = auth.uid()
  )
  select b.id, b.nickname, b.avatar_path, b.last_post_at, public.is_current_participant(b.id)
  from b
  where p_after_id is null
     or (p_after_at is not null
         and (b.last_post_at is null or b.last_post_at < p_after_at or (b.last_post_at = p_after_at and b.id < p_after_id)))
     or (p_after_at is null and b.last_post_at is null and b.id < p_after_id)
  order by b.last_post_at desc nulls last, b.id desc
  limit least(greatest(coalesce(p_limit, 21), 1), 51)
$$;

-- 2) 홈 "내 소모임"은 운영 중 모임만(p_open_only). 인자가 늘어 다시 만든다
drop function public.my_groups(int, timestamptz, uuid);
create function public.my_groups(
  p_limit int default 21,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_open_only boolean default false
)
returns table (id uuid, name text, intro text, cover_path text, species_name text, member_count int, capacity smallint,
  activity_id uuid, last_post_at timestamptz, sort_at timestamptz, new_count int)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.intro, g.cover_path, sp.name, g.member_count, g.capacity, g.activity_id, g.last_post_at, g.sort_at,
    (select count(*)::int from public.group_posts p
      where p.group_id = g.id and p.user_id <> m.user_id and p.created_at > m.last_seen_at)
  from public.group_members m
  join public.groups g on g.id = m.group_id
  join public.plant_species sp on sp.id = g.species_id
  where m.user_id = auth.uid()
    and (not p_open_only or g.status = 'open')
    and (p_after_id is null or (g.sort_at, g.id) < (p_after_at, p_after_id))
  order by g.sort_at desc, g.id desc
  limit least(greatest(coalesce(p_limit, 21), 1), 51)
$$;
revoke execute on function public.my_groups(int, timestamptz, uuid, boolean) from public, anon;
grant execute on function public.my_groups(int, timestamptz, uuid, boolean) to authenticated;

-- 3) M-MG-02 "물 주기 수정" 달력 시트 저장: add 날짜 insert(이미 있으면 무시) + remove 날짜 delete를 한 트랜잭션으로.
-- security invoker: watering_logs RLS(내 식물, 서울 오늘 이전만)가 그대로 걸린다. 미룬 날은 트리거 on_watering_change가 비운다
create function public.save_watering_days(pid uuid, p_add date[], p_remove date[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not exists (select 1 from public.plants where id = pid) then raise exception 'NOT_FOUND'; end if;
  if exists (select 1 from unnest(p_add) d where d > (now() at time zone 'Asia/Seoul')::date) then
    raise exception 'WATERING_DATE_FUTURE';
  end if;
  delete from public.watering_logs where plant_id = pid and watered_on = any(p_remove);
  insert into public.watering_logs (plant_id, watered_on)
    select pid, d from unnest(p_add) d where not (d = any(p_remove))
    on conflict (plant_id, watered_on) do nothing;
end $$;
revoke execute on function public.save_watering_days(uuid, date[], date[]) from public, anon;
grant execute on function public.save_watering_days(uuid, date[], date[]) to authenticated;
