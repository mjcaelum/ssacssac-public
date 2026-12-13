-- v1.6 소모임(설계서 9장, 01-erd 6장). 추가만 한다(기존 열·데이터는 건드리지 않음).
-- 쓰기 규칙은 DB가 막는다: 가입·나가기·내보내기·넘기기·닫기는 RPC, 글·댓글·응원·게시판은 RLS + 트리거.
-- 오류는 raise exception '<코드>' (P0001) → 서버가 같은 이름의 오류 코드로 돌려준다.

-- ───────────────────────── 테이블 ─────────────────────────

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 20),
  intro text not null check (char_length(intro) between 1 and 100),
  cover_path text not null,
  species_id uuid not null references public.plant_species (id),
  capacity smallint not null default 20 check (capacity between 5 and 50),
  leader_id uuid not null references public.profiles (id),
  activity_id uuid, -- FK eco_activities는 20261128010000_eco_activities에서
  member_count int not null default 0,
  post_count int not null default 0,
  last_post_at timestamptz,
  status text not null default 'open' check (status in ('open', 'closed')),
  closed_at timestamptz,
  hidden_at timestamptz,
  created_at timestamptz not null default now(),
  check ((status = 'closed') = (closed_at is not null))
);
create index groups_list_idx on public.groups (status, hidden_at, last_post_at desc);
create index groups_leader_idx on public.groups (leader_id);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_members_user_idx on public.group_members (user_id);

create table public.group_bans (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index group_bans_user_idx on public.group_bans (user_id);

create table public.group_boards (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 10),
  kind text not null check (kind in ('notice', 'custom')),
  sort_order smallint not null
);
create index group_boards_group_idx on public.group_boards (group_id, sort_order);
create unique index group_boards_one_notice on public.group_boards (group_id) where kind = 'notice';

create table public.group_posts (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  board_id uuid references public.group_boards (id) on delete set null,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  photo_paths text[] not null default '{}' check (cardinality(photo_paths) <= 4),
  cheer_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index group_posts_group_created_idx on public.group_posts (group_id, created_at desc);
create index group_posts_board_created_idx on public.group_posts (group_id, board_id, created_at desc);
create index group_posts_user_idx on public.group_posts (user_id);

create table public.group_post_cheers (
  post_id uuid not null references public.group_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index group_post_cheers_user_idx on public.group_post_cheers (user_id);

create table public.group_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.group_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index group_comments_post_idx on public.group_comments (post_id, created_at);
create index group_comments_user_idx on public.group_comments (user_id);

-- notifications: 소모임 알림 4종 + 대상 열(추가만)
alter table public.notifications drop constraint notifications_type_check;
alter table public.notifications add constraint notifications_type_check
  check (type in ('comment', 'cheer', 'delivery', 'group_comment', 'group_cheer', 'group_leader', 'group_closed'));
alter table public.notifications
  add column group_id uuid references public.groups (id) on delete cascade,
  add column group_post_id uuid references public.group_posts (id) on delete cascade,
  add column group_comment_id uuid references public.group_comments (id) on delete cascade;
create index notifications_group_idx on public.notifications (group_id);
create index notifications_group_post_idx on public.notifications (group_post_id);
create index notifications_group_comment_idx on public.notifications (group_comment_id);

-- ───────────────────────── 도우미 함수 ─────────────────────────
-- RLS 안에서 쓰는 판정. security definer라 group_members RLS를 다시 타지 않는다(재귀 방지).

create function public.is_group_member(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_members where group_id = gid and user_id = auth.uid())
$$;

create function public.is_group_leader(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = gid and leader_id = auth.uid())
$$;

-- 모임을 읽을 수 있는가: 숨기지 않은 모임은 로그인 사용자 누구나, 숨긴 모임은 멤버·운영자만
create function public.can_read_group(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.groups g
    where g.id = gid and (g.hidden_at is null or public.is_group_member(gid) or public.is_admin())
  )
$$;

-- 쓰기 공통 검사: 열린 모임의 멤버인지. 아니면 예외
create function public.assert_group_writable(gid uuid, uid uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
declare st text;
begin
  select status into st from public.groups where id = gid;
  if st is null then raise exception 'NOT_FOUND'; end if;
  if not exists (select 1 from public.group_members where group_id = gid and user_id = uid) then
    raise exception 'NOT_MEMBER';
  end if;
  if st <> 'open' then raise exception 'GROUP_CLOSED'; end if;
end $$;

-- ───────────────────────── 트리거 ─────────────────────────

-- groups 수정 검사. 열 권한으로 사용자는 name·intro·cover_path·capacity·activity_id·hidden_at만 바꿀 수 있다.
-- species_id·leader_id·status는 RPC(security definer)만 바꾼다.
create function public.groups_guard() returns trigger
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
    -- 사용자 세션의 수정만 검사(트리거·RPC 안의 카운트 갱신은 auth.uid()가 있어도 이 열들을 안 바꾼다)
    -- 활동 삭제의 FK set null(activity_id만 null로)은 통과
    if (new.name, new.intro, new.cover_path, new.capacity) is distinct from (old.name, old.intro, old.cover_path, old.capacity)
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
create trigger groups_guard before insert or update on public.groups
  for each row execute function public.groups_guard();

-- 멤버 수
create function public.on_group_member_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.groups set member_count = member_count + 1 where id = new.group_id;
    return new;
  end if;
  update public.groups set member_count = greatest(member_count - 1, 0) where id = old.group_id;
  return old;
end $$;
create trigger group_members_change after insert or delete on public.group_members
  for each row execute function public.on_group_member_change();

-- 게시판: custom 4개 한도, notice는 하나·이름 고정·삭제 불가, 모임 열려 있을 때만
create function public.group_boards_guard() returns trigger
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
  return new;
end $$;
create trigger group_boards_guard before insert or update or delete on public.group_boards
  for each row execute function public.group_boards_guard();

-- 모임 글 검사: 멤버·열린 모임, 게시판은 그 모임 것, 공지는 모임장만, 사진은 users/{uid}/group-posts/{파일}
create function public.group_posts_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare b public.group_boards;
begin
  if tg_op = 'UPDATE' and (new.group_id <> old.group_id or new.user_id <> old.user_id) then
    raise exception 'INVALID_INPUT';
  end if;
  -- 게시판 삭제의 FK set null(글은 "전체"에만 남음)은 검사 없이 통과. 작성자가 나간 글이어도 막지 않는다
  if tg_op = 'UPDATE' and new.board_id is null and old.board_id is not null
     and (new.body, new.photo_paths, new.edited_at) is not distinct from (old.body, old.photo_paths, old.edited_at) then
    return new;
  end if;
  perform public.assert_group_writable(new.group_id, new.user_id);
  if new.board_id is not null and (tg_op = 'INSERT' or new.board_id is distinct from old.board_id) then
    select * into b from public.group_boards where id = new.board_id;
    if b.group_id is distinct from new.group_id then raise exception 'NOT_FOUND'; end if;
    if b.kind = 'notice' and not exists (select 1 from public.groups where id = new.group_id and leader_id = new.user_id) then
      raise exception 'LEADER_ONLY';
    end if;
  end if;
  if tg_op = 'INSERT' or new.photo_paths is distinct from old.photo_paths then
    if exists (select 1 from unnest(new.photo_paths) x
               where x not like 'users/' || new.user_id || '/group-posts/%'
                  or x like '%..%' or cardinality(string_to_array(x, '/')) <> 4) then
      raise exception 'INVALID_INPUT';
    end if;
  end if;
  return new;
end $$;
create trigger group_posts_guard before insert or update on public.group_posts
  for each row execute function public.group_posts_guard();

-- 글 수·최근 글 시각
create function public.on_group_post_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    update public.groups set post_count = post_count + 1, last_post_at = new.created_at where id = new.group_id;
    return new;
  end if;
  update public.groups set post_count = greatest(post_count - 1, 0),
    last_post_at = (select max(created_at) from public.group_posts where group_id = old.group_id)
  where id = old.group_id;
  return old;
end $$;
create trigger group_posts_change after insert or delete on public.group_posts
  for each row execute function public.on_group_post_change();

-- 응원·댓글 추가 검사: 그 글 모임의 멤버, 모임 열림
create function public.group_reaction_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare gid uuid;
begin
  select group_id into gid from public.group_posts where id = new.post_id;
  if gid is null then raise exception 'NOT_FOUND'; end if;
  perform public.assert_group_writable(gid, new.user_id);
  return new;
end $$;
create trigger group_post_cheers_guard before insert on public.group_post_cheers
  for each row execute function public.group_reaction_guard();
create trigger group_comments_guard before insert on public.group_comments
  for each row execute function public.group_reaction_guard();

-- 응원 수 + 알림(자기 글 제외, 취소하면 알림도 지움)
create function public.on_group_cheer_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid; gid uuid;
begin
  if tg_op = 'INSERT' then
    update public.group_posts set cheer_count = cheer_count + 1 where id = new.post_id returning user_id, group_id into owner, gid;
    if owner is distinct from new.user_id then
      insert into public.notifications (user_id, type, actor_id, group_id, group_post_id)
      values (owner, 'group_cheer', new.user_id, gid, new.post_id);
    end if;
    return new;
  end if;
  update public.group_posts set cheer_count = greatest(cheer_count - 1, 0) where id = old.post_id;
  delete from public.notifications where type = 'group_cheer' and group_post_id = old.post_id and actor_id = old.user_id;
  return old;
end $$;
create trigger group_post_cheers_change after insert or delete on public.group_post_cheers
  for each row execute function public.on_group_cheer_change();

-- 댓글 수 + 알림(자기 글 제외). 알림은 group_comment_id cascade로 지워진다
create function public.on_group_comment_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid; gid uuid;
begin
  if tg_op = 'INSERT' then
    update public.group_posts set comment_count = comment_count + 1 where id = new.post_id returning user_id, group_id into owner, gid;
    if owner is distinct from new.user_id then
      insert into public.notifications (user_id, type, actor_id, group_id, group_post_id, group_comment_id)
      values (owner, 'group_comment', new.user_id, gid, new.post_id, new.id);
    end if;
    return new;
  end if;
  update public.group_posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
  return old;
end $$;
create trigger group_comments_change after insert or delete on public.group_comments
  for each row execute function public.on_group_comment_change();

-- 탈퇴(profiles 삭제) 전: 모임장인 모임은 가장 먼저 가입한 다른 멤버에게 넘긴다(알림 group_leader).
-- 다른 멤버가 없으면 모임을 지운다(01-erd는 "닫는다"지만 leader_id FK 때문에 남길 수 없다).
-- 넘겨받는 사람이 이미 모임장 2개여도 넘긴다(예외).
create function public.profiles_before_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
declare g record; heir uuid;
begin
  for g in select id from public.groups where leader_id = old.id for update loop
    select user_id into heir from public.group_members
      where group_id = g.id and user_id <> old.id order by joined_at, user_id limit 1;
    if heir is null then
      delete from public.groups where id = g.id;
    else
      update public.groups set leader_id = heir where id = g.id;
      insert into public.notifications (user_id, type, group_id) values (heir, 'group_leader', g.id);
    end if;
  end loop;
  return old;
end $$;
create trigger profiles_before_delete before delete on public.profiles
  for each row execute function public.profiles_before_delete();

-- ───────────────────────── RPC ─────────────────────────

-- M-C-05 모임 만들기: 모임 + 모임장 멤버 + 게시판(공지·자유게시판·가입인사). 열린 모임장 모임 2개 한도
create function public.create_group(p_name text, p_intro text, p_cover_path text, p_species_id uuid, p_capacity int)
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
  insert into public.group_boards (group_id, name, kind, sort_order) values
    (gid, '공지', 'notice', 0), (gid, '자유게시판', 'custom', 1), (gid, '가입인사', 'custom', 2);
  return gid;
end $$;

-- M-C-02 가입하기. 'JOINED' / 'ALREADY_MEMBER'. 오류 NOT_FOUND·GROUP_CLOSED·GROUP_BANNED·GROUP_FULL·SPECIES_REQUIRED
create function public.join_group(gid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); g public.groups;
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  select * into g from public.groups where id = gid for update;
  if g.id is null or (g.hidden_at is not null and not public.is_admin()
      and not exists (select 1 from public.group_members where group_id = gid and user_id = uid)) then
    raise exception 'NOT_FOUND';
  end if;
  if exists (select 1 from public.group_members where group_id = gid and user_id = uid) then return 'ALREADY_MEMBER'; end if;
  if g.status <> 'open' then raise exception 'GROUP_CLOSED'; end if;
  if exists (select 1 from public.group_bans where group_id = gid and user_id = uid) then raise exception 'GROUP_BANNED'; end if;
  if g.member_count >= g.capacity then raise exception 'GROUP_FULL'; end if;
  if not exists (select 1 from public.plants where user_id = uid and species_id = g.species_id) then
    raise exception 'SPECIES_REQUIRED';
  end if;
  insert into public.group_members (group_id, user_id) values (gid, uid);
  return 'JOINED';
end $$;

-- 모임 나가기. 모임장은 LEADER_CANNOT_LEAVE. 멤버가 아니면 아무것도 안 함. 글·댓글은 남는다
create function public.leave_group(gid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if exists (select 1 from public.groups where id = gid and leader_id = uid) then raise exception 'LEADER_CANNOT_LEAVE'; end if;
  delete from public.group_members where group_id = gid and user_id = uid;
end $$;

-- 모임장 동작 공통: 잠그고 모임장·열림 확인
create function public.lock_led_group(gid uuid) returns public.groups
language plpgsql security definer set search_path = '' as $$
declare g public.groups;
begin
  if auth.uid() is null then raise exception 'UNAUTHENTICATED'; end if;
  select * into g from public.groups where id = gid for update;
  if g.id is null then raise exception 'NOT_FOUND'; end if;
  if g.leader_id <> auth.uid() then raise exception 'LEADER_ONLY'; end if;
  if g.status <> 'open' then raise exception 'GROUP_CLOSED'; end if;
  return g;
end $$;

-- 내보내기: 멤버 삭제 + group_bans(다시 가입 못 함). 글·댓글은 남는다
create function public.remove_member(gid uuid, uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_led_group(gid);
  if uid = auth.uid() then raise exception 'INVALID_INPUT'; end if;
  delete from public.group_members where group_id = gid and user_id = uid;
  if not found then raise exception 'NOT_FOUND'; end if;
  insert into public.group_bans (group_id, user_id) values (gid, uid) on conflict do nothing;
end $$;

-- 모임장 넘기기: 받는 사람은 멤버여야 하고, 그 사람이 이미 열린 모임 2개의 모임장이면 GROUP_LIMIT. 알림 group_leader
create function public.transfer_leader(gid uuid, uid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_led_group(gid);
  if uid = auth.uid() then raise exception 'INVALID_INPUT'; end if;
  if not exists (select 1 from public.group_members where group_id = gid and user_id = uid) then raise exception 'NOT_FOUND'; end if;
  perform pg_advisory_xact_lock(hashtext('group_leader:' || uid));
  if (select count(*) from public.groups where leader_id = uid and status = 'open') >= 2 then raise exception 'GROUP_LIMIT'; end if;
  update public.groups set leader_id = uid where id = gid;
  insert into public.notifications (user_id, type, actor_id, group_id) values (uid, 'group_leader', auth.uid(), gid);
end $$;

-- 모임 닫기: status closed + closed_at, 다른 멤버에게 알림 group_closed. 7일 뒤 purge_closed_groups가 지운다
create function public.close_group(gid uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.lock_led_group(gid);
  update public.groups set status = 'closed', closed_at = now() where id = gid;
  insert into public.notifications (user_id, type, actor_id, group_id)
    select m.user_id, 'group_closed', auth.uid(), gid from public.group_members m
    where m.group_id = gid and m.user_id <> auth.uid();
end $$;

-- 모임 화면을 열 때: 내 last_seen_at = now() (멤버가 아니면 아무것도 안 함)
create function public.touch_group(gid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.group_members set last_seen_at = now() where group_id = gid and user_id = auth.uid()
$$;

-- 내 소모임(M-C-01 mine, 홈 내 소모임): 최근 글 순(없으면 만든 시각), keyset 커서 (sort_at, id).
-- new_count = 내 last_seen_at 뒤 다른 사람 글 수
create function public.my_groups(p_limit int default 21, p_after_at timestamptz default null, p_after_id uuid default null)
returns table (id uuid, name text, intro text, cover_path text, species_name text, member_count int, capacity smallint,
  activity_id uuid, last_post_at timestamptz, sort_at timestamptz, new_count int)
language sql stable security definer set search_path = '' as $$
  select g.id, g.name, g.intro, g.cover_path, sp.name, g.member_count, g.capacity, g.activity_id, g.last_post_at,
    coalesce(g.last_post_at, g.created_at),
    (select count(*)::int from public.group_posts p
      where p.group_id = g.id and p.user_id <> m.user_id and p.created_at > m.last_seen_at)
  from public.group_members m
  join public.groups g on g.id = m.group_id
  join public.plant_species sp on sp.id = g.species_id
  where m.user_id = auth.uid()
    and (p_after_id is null or (coalesce(g.last_post_at, g.created_at), g.id) < (p_after_at, p_after_id))
  order by coalesce(g.last_post_at, g.created_at) desc, g.id desc
  limit least(greatest(coalesce(p_limit, 21), 1), 51)
$$;

-- 예약 작업(하루 한 번, V6-16 크론이 service role로 부른다): 닫은 지 7일 지난 모임을 지운다(cascade로 글·댓글·멤버·알림).
-- 지운 모임의 Storage 경로(커버 + 글 사진)를 돌려준다 → 크론이 파일을 지운다
create function public.purge_closed_groups() returns setof text
language plpgsql security definer set search_path = '' as $$
declare ids uuid[];
begin
  select array_agg(id) into ids from public.groups where status = 'closed' and closed_at < now() - interval '7 days';
  if ids is null then return; end if;
  return query
    select cover_path from public.groups where id = any(ids)
    union all
    select unnest(photo_paths) from public.group_posts where group_id = any(ids);
  delete from public.groups where id = any(ids);
end $$;

-- ───────────────────────── 권한 ─────────────────────────

revoke execute on function public.is_group_member(uuid), public.is_group_leader(uuid), public.can_read_group(uuid),
  public.assert_group_writable(uuid, uuid), public.groups_guard(), public.on_group_member_change(),
  public.group_boards_guard(), public.group_posts_guard(), public.on_group_post_change(), public.group_reaction_guard(),
  public.on_group_cheer_change(), public.on_group_comment_change(), public.profiles_before_delete(),
  public.create_group(text, text, text, uuid, int), public.join_group(uuid), public.leave_group(uuid),
  public.lock_led_group(uuid), public.remove_member(uuid, uuid), public.transfer_leader(uuid, uuid),
  public.close_group(uuid), public.touch_group(uuid), public.my_groups(int, timestamptz, uuid),
  public.purge_closed_groups() from public, anon, authenticated;
grant execute on function public.is_group_member(uuid), public.is_group_leader(uuid), public.can_read_group(uuid),
  public.create_group(text, text, text, uuid, int), public.join_group(uuid), public.leave_group(uuid),
  public.remove_member(uuid, uuid), public.transfer_leader(uuid, uuid), public.close_group(uuid),
  public.touch_group(uuid), public.my_groups(int, timestamptz, uuid) to authenticated;
grant execute on function public.purge_closed_groups() to service_role;

revoke all on public.groups, public.group_members, public.group_bans, public.group_boards, public.group_posts,
  public.group_post_cheers, public.group_comments from anon;
revoke insert, update, delete on public.groups, public.group_members, public.group_bans from authenticated;
grant update (name, intro, cover_path, capacity, activity_id, hidden_at) on public.groups to authenticated;
grant delete on public.groups to authenticated; -- 운영자만(정책)
revoke insert, update on public.group_boards, public.group_posts, public.group_post_cheers, public.group_comments from authenticated;
grant insert (group_id, name, kind) on public.group_boards to authenticated;
grant update (name) on public.group_boards to authenticated;
grant insert (id, group_id, board_id, user_id, body, photo_paths) on public.group_posts to authenticated;
grant update (board_id, body, photo_paths, edited_at) on public.group_posts to authenticated;
grant insert (post_id, user_id) on public.group_post_cheers to authenticated;
grant insert (post_id, user_id, body) on public.group_comments to authenticated;

-- ───────────────────────── RLS ─────────────────────────

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_bans enable row level security;
alter table public.group_boards enable row level security;
alter table public.group_posts enable row level security;
alter table public.group_post_cheers enable row level security;
alter table public.group_comments enable row level security;

create policy groups_read on public.groups for select to authenticated
  using (hidden_at is null or (select public.is_admin()) or public.is_group_member(id));
create policy groups_update on public.groups for update to authenticated
  using (leader_id = (select auth.uid()) or (select public.is_admin()))
  with check (leader_id = (select auth.uid()) or (select public.is_admin()));
create policy groups_delete on public.groups for delete to authenticated
  using ((select public.is_admin()));

create policy group_members_read on public.group_members for select to authenticated
  using (public.can_read_group(group_id));

create policy group_bans_read on public.group_bans for select to authenticated
  using (public.is_group_leader(group_id) or (select public.is_admin()));

create policy group_boards_read on public.group_boards for select to authenticated
  using (public.can_read_group(group_id));
create policy group_boards_insert on public.group_boards for insert to authenticated
  with check (kind = 'custom' and public.is_group_leader(group_id));
create policy group_boards_update on public.group_boards for update to authenticated
  using (kind = 'custom' and public.is_group_leader(group_id))
  with check (kind = 'custom' and public.is_group_leader(group_id));
create policy group_boards_delete on public.group_boards for delete to authenticated
  using (kind = 'custom' and public.is_group_leader(group_id));

create policy group_posts_read on public.group_posts for select to authenticated
  using (public.can_read_group(group_id));
create policy group_posts_insert on public.group_posts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy group_posts_update on public.group_posts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy group_posts_delete on public.group_posts for delete to authenticated
  using (user_id = (select auth.uid()) or public.is_group_leader(group_id) or (select public.is_admin()));

create policy group_post_cheers_read on public.group_post_cheers for select to authenticated
  using (exists (select 1 from public.group_posts p where p.id = post_id));
create policy group_post_cheers_insert on public.group_post_cheers for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy group_post_cheers_delete on public.group_post_cheers for delete to authenticated
  using (user_id = (select auth.uid()));

create policy group_comments_read on public.group_comments for select to authenticated
  using (exists (select 1 from public.group_posts p where p.id = post_id));
create policy group_comments_insert on public.group_comments for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy group_comments_delete on public.group_comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin())
    or exists (select 1 from public.group_posts p where p.id = post_id and public.is_group_leader(p.group_id)));
