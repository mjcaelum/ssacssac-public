-- 첫 미션 온보딩(FM, 2026-12-08, docs/onboarding-first-mission-spec.md).
-- 씨앗 박사 인트로(M-LG-03)를 지우고, 첫 로그인 흐름을 끝냈는지는 onboarded_at으로, 홈 첫 미션 카드 상태는 first_mission으로 둔다.

-- ── profiles.intro_seen_at → onboarded_at ──
-- 이름을 바꿔도 열 권한은 따라가지만, 문서와 같게 권한을 새 이름으로 다시 적어 둔다.
alter table public.profiles rename column intro_seen_at to onboarded_at;
grant update (onboarded_at) on public.profiles to authenticated;

-- ── app_settings.intro_lines 삭제(A-ST-01 인트로 대사 칸 없음) ──
alter table public.app_settings drop column intro_lines;

-- ── profiles.first_mission ──
-- 키: welcomeSeen·hidden·collapsed·celebrated(불리언), completed: {registerPlant, water, firstRecord, cheer}. 없는 키는 false.
-- 본인 update 권한은 주지 않는다(완료 플래그 위조 방지): completed는 아래 트리거, 나머지는 set_first_mission만 쓴다.
alter table public.profiles add column first_mission jsonb not null default '{}'::jsonb
  check (jsonb_typeof(first_mission) = 'object');
grant select (onboarded_at, first_mission) on public.profiles to authenticated;

-- 미션 하나를 완료로. 이미 true면 행을 건드리지 않는다. 삭제·취소로는 되돌리지 않는다.
create function public.complete_first_mission(uid uuid, mission text) returns void
language sql security definer set search_path = '' as $$
  update public.profiles
     set first_mission = first_mission
       || jsonb_build_object('completed', coalesce(first_mission -> 'completed', '{}'::jsonb) || jsonb_build_object(mission, true))
   where id = uid
     and coalesce((first_mission -> 'completed' ->> mission)::boolean, false) = false;
$$;
revoke execute on function public.complete_first_mission(uuid, text) from public, anon, authenticated;

create function public.on_first_mission_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  if tg_table_name = 'plants' then
    perform public.complete_first_mission(new.user_id, 'registerPlant');
  elsif tg_table_name = 'watering_logs' then
    -- "아직 축축해요"는 plants.snoozed_to 갱신이라 여기로 오지 않는다
    select user_id into owner from public.plants where id = new.plant_id;
    perform public.complete_first_mission(owner, 'water');
  elsif tg_table_name = 'posts' then
    perform public.complete_first_mission(new.user_id, 'firstRecord');
  elsif tg_table_name = 'cheers' then
    select user_id into owner from public.posts where id = new.post_id;
    if owner is distinct from new.user_id then
      perform public.complete_first_mission(new.user_id, 'cheer');
    end if;
  end if;
  return null;
end $$;
revoke execute on function public.on_first_mission_insert() from public, anon, authenticated;

create trigger plants_first_mission after insert on public.plants
  for each row execute function public.on_first_mission_insert();
create trigger watering_logs_first_mission after insert on public.watering_logs
  for each row execute function public.on_first_mission_insert();
create trigger posts_first_mission after insert on public.posts
  for each row execute function public.on_first_mission_insert();
create trigger cheers_first_mission after insert on public.cheers
  for each row execute function public.on_first_mission_insert();

-- 화면 상태 네 값만 본인 행에 합친다(completed는 못 바꿈). 서버 setFirstMission이 부른다.
create function public.set_first_mission(patch jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  k text;
  result jsonb;
begin
  if uid is null then
    raise exception 'UNAUTHENTICATED' using errcode = '42501';
  end if;
  if jsonb_typeof(patch) <> 'object' or patch = '{}'::jsonb then
    raise exception 'INVALID_INPUT' using errcode = '22023';
  end if;
  for k in select jsonb_object_keys(patch) loop
    if k not in ('welcomeSeen', 'hidden', 'collapsed', 'celebrated') or jsonb_typeof(patch -> k) <> 'boolean' then
      raise exception 'INVALID_INPUT' using errcode = '22023';
    end if;
  end loop;
  update public.profiles set first_mission = first_mission || patch where id = uid returning first_mission into result;
  return result;
end $$;
revoke execute on function public.set_first_mission(jsonb) from public, anon;
grant execute on function public.set_first_mission(jsonb) to authenticated;
