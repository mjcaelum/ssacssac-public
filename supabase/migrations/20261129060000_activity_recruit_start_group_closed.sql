-- mj 결정 2026-11-29 (05-open-questions D22·D25). 함수만 바꾼다.

-- D22: 모집 시작 전(서울 오늘 < recruit_start) 활동은 "진행 중"이 아니다 → 신청(mark_activity_applied·eco_participations_guard),
-- 모임장 고르기(groups_activity_guard)가 ACTIVITY_CLOSED로 거절한다. 운영자 화면은 이 함수를 쓰지 않는다("예정")
create or replace function public.activity_is_open(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eco_activities a
    where a.id = aid and a.visible
      and a.recruit_start <= (now() at time zone 'Asia/Seoul')::date
      and (a.recruit_end is null or (now() at time zone 'Asia/Seoul')::date <= a.recruit_end)
  )
$$;

-- D25: 내 소모임(홈 포함)에 닫힘 여부. 반환 열이 늘어 다시 만든다
drop function public.my_groups(int, timestamptz, uuid, boolean);
create function public.my_groups(
  p_limit int default 21,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_open_only boolean default false
)
returns table (id uuid, name text, intro text, cover_path text, species_name text, member_count int, capacity smallint,
  activity_id uuid, last_post_at timestamptz, sort_at timestamptz, new_count int, status text)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.intro, g.cover_path, sp.name, g.member_count, g.capacity, g.activity_id, g.last_post_at, g.sort_at,
    (select count(*)::int from public.group_posts p
      where p.group_id = g.id and p.user_id <> m.user_id and p.created_at > m.last_seen_at),
    g.status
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
