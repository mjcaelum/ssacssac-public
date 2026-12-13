-- V6 화면 연결 요청(frontend·admin) 반영. 열 추가·정책·함수만 바꾼다.

-- 1) 가입인사 게시판을 이름이 아닌 값으로 알 수 있게(이름은 모임장이 바꿀 수 있다). 기존 모임은 만들 때 생긴 "가입인사"(sort_order 2)에 표시
alter table public.group_boards add column is_greeting boolean not null default false;
update public.group_boards set is_greeting = true where kind = 'custom' and name = '가입인사' and sort_order = 2;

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
  insert into public.group_boards (group_id, name, kind, is_greeting) values (gid, '가입인사', 'custom', true);
  return gid;
end $$;

-- 2) MY 환경활동 탭: 노출을 내린 활동도 내가 신청·참여한 것이면 읽힌다(이미 진행한 활동 기록은 빼지 않음, 설계서 10장)
drop policy eco_activities_read on public.eco_activities;
create policy eco_activities_read on public.eco_activities for select to authenticated
  using (visible or (select public.is_admin())
    or exists (select 1 from public.eco_participations p where p.activity_id = id and p.user_id = (select auth.uid())));
