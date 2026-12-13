-- 20261128000000_groups 보완(서버 함수 V6-02를 붙이며 찾음, 이미 적용된 파일은 고치지 않는다).
-- 1) 내가 내보내진 모임인지 화면이 알아야 한다(GroupDetail.me.banned) → 본인 ban 행은 읽을 수 있게
-- 2) 목록 정렬 "최근 글 순(없으면 만든 시각)"을 keyset으로 쓰려고 sort_at 열
-- 3) 게시판 순서는 트리거가 맨 끝으로 정한다(사용자 insert에 sort_order 권한이 없음)

drop policy group_bans_read on public.group_bans;
create policy group_bans_read on public.group_bans for select to authenticated
  using (user_id = (select auth.uid()) or public.is_group_leader(group_id) or (select public.is_admin()));

alter table public.groups add column sort_at timestamptz generated always as (coalesce(last_post_at, created_at)) stored;
drop index public.groups_list_idx;
create index groups_list_idx on public.groups (status, hidden_at, sort_at desc, id desc);

alter table public.group_boards alter column sort_order set default 0;
revoke insert on public.group_boards from authenticated;
grant insert (id, group_id, name, kind) on public.group_boards to authenticated;

create or replace function public.group_boards_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare st text;
begin
  select status into st from public.groups where id = coalesce(new.group_id, old.group_id) for update;
  if tg_op = 'DELETE' then
    -- 모임 삭제 cascade(모임 행이 이미 없음)는 통과
    if st is null then return old; end if;
    if old.kind = 'notice' then raise exception 'BOARD_LOCKED'; end if;
    if st <> 'open' then raise exception 'GROUP_CLOSED'; end if;
    return old;
  end if;
  if st is distinct from 'open' then raise exception 'GROUP_CLOSED'; end if;
  if tg_op = 'UPDATE' then
    if old.kind = 'notice' then raise exception 'BOARD_LOCKED'; end if;
    if new.group_id <> old.group_id or new.kind <> old.kind then raise exception 'INVALID_INPUT'; end if;
    return new;
  end if;
  if new.kind = 'custom' and (select count(*) from public.group_boards where group_id = new.group_id and kind = 'custom') >= 4 then
    raise exception 'BOARD_LIMIT';
  end if;
  if new.kind = 'notice' and exists (select 1 from public.group_boards where group_id = new.group_id and kind = 'notice') then
    raise exception 'BOARD_LOCKED';
  end if;
  new.sort_order := coalesce((select max(sort_order) from public.group_boards where group_id = new.group_id), -1) + 1;
  return new;
end $$;

-- 게시판을 한 줄씩 넣어 트리거가 앞 줄을 보고 순서를 정하게 한다(공지 0, 자유게시판 1, 가입인사 2)
create or replace function public.create_group(p_name text, p_intro text, p_cover_path text, p_species_id uuid, p_capacity int)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); gid uuid;
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  perform pg_advisory_xact_lock(hashtext('group_leader:' || uid));
  if (select count(*) from public.groups where leader_id = uid and status = 'open') >= 2 then
    raise exception 'GROUP_LIMIT';
  end if;
  insert into public.groups (name, intro, cover_path, species_id, capacity, leader_id)
  values (btrim(p_name), btrim(p_intro), p_cover_path, p_species_id, coalesce(p_capacity, 20), uid)
  returning id into gid;
  insert into public.group_members (group_id, user_id) values (gid, uid);
  insert into public.group_boards (group_id, name, kind) values (gid, '공지', 'notice');
  insert into public.group_boards (group_id, name, kind) values (gid, '자유게시판', 'custom');
  insert into public.group_boards (group_id, name, kind) values (gid, '가입인사', 'custom');
  return gid;
end $$;

revoke execute on function public.group_boards_guard(), public.create_group(text, text, text, uuid, int) from public, anon;
revoke execute on function public.group_boards_guard() from authenticated;
grant execute on function public.create_group(text, text, text, uuid, int) to authenticated;
