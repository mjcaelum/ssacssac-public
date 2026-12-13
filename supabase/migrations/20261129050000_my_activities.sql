-- M-MY-01 환경활동 탭 무한 스크롤(mj 요청 2026-11-29). 정렬 키 = 활동 날짜, 상시 활동은 신청한 날(서울, CSV로만 확인된 행은 행이 생긴 날).
-- keyset 커서 (sort_on, activity_id) desc. security invoker: 내 참여 행·읽을 수 있는 활동만(RLS)
create function public.my_activities(p_after_on date default null, p_after_id uuid default null, p_limit int default 21)
returns table (activity_id uuid, title text, image_path text, starts_on date, confirmed_at timestamptz, sort_on date)
language sql stable security invoker set search_path = '' as $$
  select a.id, a.title, a.image_path, a.starts_on, x.confirmed_at, x.sort_on
  from (
    select p.activity_id, p.confirmed_at,
      coalesce(e.starts_on, (coalesce(p.applied_at, p.created_at) at time zone 'Asia/Seoul')::date) as sort_on
    from public.eco_participations p
    join public.eco_activities e on e.id = p.activity_id
    where p.user_id = auth.uid()
  ) x
  join public.eco_activities a on a.id = x.activity_id
  where p_after_id is null or (x.sort_on, x.activity_id) < (p_after_on, p_after_id)
  order by x.sort_on desc, x.activity_id desc
  limit least(greatest(coalesce(p_limit, 21), 1), 51)
$$;
revoke execute on function public.my_activities(date, uuid, int) from public, anon;
grant execute on function public.my_activities(date, uuid, int) to authenticated;
