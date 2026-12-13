-- 커버 사진 설정(mj 요청 2026-11-29, 01-erd groups.cover_crop). 목록·홈 동그라미 영역 { x, y, size }. null = 가운데, 짧은 변의 80%

-- x·y는 원본 폭·높이 대비, size는 짧은 변 대비라 DB는 사진 비율을 모른다. 그래서 여기서는 키 3개·숫자형·0≤x,y≤1·0.1≤size≤1과
-- 비율과 무관하게 참인 least(x, y) + size ≤ 1(짧은 변 쪽 축에서는 x 또는 y + size ≤ 1이어야 함)까지만 본다. 긴 변 쪽 넘침은 서버(zod)도 못 본다.
alter table public.groups add column cover_crop jsonb
  constraint groups_cover_crop_check check (
    cover_crop is null or case when jsonb_typeof(cover_crop) = 'object'
          and cover_crop ?& array['x', 'y', 'size']
          and cover_crop - 'x' - 'y' - 'size' = '{}'::jsonb
          and jsonb_typeof(cover_crop -> 'x') = 'number'
          and jsonb_typeof(cover_crop -> 'y') = 'number'
          and jsonb_typeof(cover_crop -> 'size') = 'number'
      then (cover_crop ->> 'x')::numeric between 0 and 1
       and (cover_crop ->> 'y')::numeric between 0 and 1
       and (cover_crop ->> 'size')::numeric between 0.1 and 1
       and least((cover_crop ->> 'x')::numeric, (cover_crop ->> 'y')::numeric) + (cover_crop ->> 'size')::numeric <= 1
      else false end
  );

-- 모임장 수정 열에 cover_crop(열 권한 + groups_guard의 모임장·열린 모임 검사)
grant update (cover_crop) on public.groups to authenticated;

create or replace function public.groups_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.cover_path is distinct from old.cover_path then
    if new.cover_path not like 'users/' || new.leader_id || '/groups/%'
       or new.cover_path like '%..%' or cardinality(string_to_array(new.cover_path, '/')) <> 4 then
      raise exception 'INVALID_INPUT';
    end if;
  end if;
  if tg_op = 'UPDATE' then
    if new.species_id is distinct from old.species_id then raise exception 'INVALID_INPUT'; end if;
    if (new.name, new.intro, new.cover_path, new.cover_crop, new.capacity) is distinct from (old.name, old.intro, old.cover_path, old.cover_crop, old.capacity)
       or (new.activity_id is not null and new.activity_id is distinct from old.activity_id) then
      if old.leader_id is distinct from auth.uid() then raise exception 'LEADER_ONLY'; end if;
      if old.status <> 'open' then raise exception 'GROUP_CLOSED'; end if;
      if new.capacity < new.member_count then raise exception 'CAPACITY_TOO_SMALL'; end if;
    end if;
    if new.hidden_at is distinct from old.hidden_at and not public.is_admin() then
      raise exception 'FORBIDDEN';
    end if;
  end if;
  return new;
end $$;

-- create_group에 p_cover_crop. 오버로드가 둘이면 PostgREST가 모호해지므로 5인자를 지우고 기본값 있는 6인자로(배포된 5인자 이름 호출도 그대로 맞는다)
drop function public.create_group(text, text, text, uuid, int);
create function public.create_group(p_name text, p_intro text, p_cover_path text, p_species_id uuid, p_capacity int,
  p_cover_crop jsonb default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); gid uuid;
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  perform pg_advisory_xact_lock(hashtext('group_leader:' || uid));
  if (select count(*) from public.groups where leader_id = uid and status = 'open') >= 2 then
    raise exception 'GROUP_LIMIT';
  end if;
  insert into public.groups (name, intro, cover_path, cover_crop, species_id, capacity, leader_id)
  values (btrim(p_name), btrim(p_intro), p_cover_path, p_cover_crop, p_species_id, coalesce(p_capacity, 20), uid)
  returning id into gid;
  insert into public.group_members (group_id, user_id) values (gid, uid);
  insert into public.group_boards (group_id, name, kind) values (gid, '공지', 'notice');
  insert into public.group_boards (group_id, name, kind) values (gid, '자유게시판', 'custom');
  insert into public.group_boards (group_id, name, kind, is_greeting) values (gid, '가입인사', 'custom', true);
  return gid;
end $$;
revoke execute on function public.create_group(text, text, text, uuid, int, jsonb) from public, anon;
grant execute on function public.create_group(text, text, text, uuid, int, jsonb) to authenticated;

-- my_groups가 cover_crop도 돌려준다(반환 열이 늘어 다시 만든다. 새 열은 맨 끝)
drop function public.my_groups(int, timestamptz, uuid, boolean);
create function public.my_groups(
  p_limit int default 21,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_open_only boolean default false
)
returns table (id uuid, name text, intro text, cover_path text, species_name text, member_count int, capacity smallint,
  activity_id uuid, last_post_at timestamptz, sort_at timestamptz, new_count int, status text, cover_crop jsonb)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.intro, g.cover_path, sp.name, g.member_count, g.capacity, g.activity_id, g.last_post_at, g.sort_at,
    (select count(*)::int from public.group_posts p
      where p.group_id = g.id and p.user_id <> m.user_id and p.created_at > m.last_seen_at),
    g.status, g.cover_crop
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
