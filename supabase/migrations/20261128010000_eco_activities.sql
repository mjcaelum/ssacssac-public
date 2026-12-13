-- v1.6 환경활동(설계서 10장, 01-erd 6장). 운영자가 올리고, 모임장이 하나를 골라 모임에 보여 준다.
-- "신청했어요"는 사용자의 자기 신고(서울환경연합과 데이터로 잇지 않음, mj 결정 2026-11-28).

create table public.eco_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 30),
  intro text not null default '' check (char_length(intro) <= 300),
  image_path text check (image_path like 'admin/activities/%'),
  starts_on date,
  time_label text check (char_length(time_label) <= 20),
  place text check (char_length(place) <= 30),
  apply_url text not null check (apply_url ~ '^https://'),
  recruit_start date not null,
  recruit_end date,
  capacity int check (capacity > 0),
  visible boolean not null default true,
  created_at timestamptz not null default now(),
  check (recruit_end is null or recruit_end >= recruit_start)
);
create index eco_activities_recruit_idx on public.eco_activities (visible, recruit_end);

alter table public.groups add constraint groups_activity_fk
  foreign key (activity_id) references public.eco_activities (id) on delete set null;
create index groups_activity_idx on public.groups (activity_id);

create table public.eco_participations (
  activity_id uuid not null references public.eco_activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  group_id uuid references public.groups (id) on delete set null,
  applied_at timestamptz not null default now(),
  confirmed_at timestamptz,
  confirm_method text check (confirm_method in ('csv', 'onsite', 'manual')),
  created_at timestamptz not null default now(),
  primary key (activity_id, user_id),
  check ((confirmed_at is null) = (confirm_method is null))
);
create index eco_participations_user_idx on public.eco_participations (user_id);
create index eco_participations_group_idx on public.eco_participations (activity_id, group_id);

-- 진행 중 = 노출 중이고 서울 오늘 ≤ 모집 끝(없으면 상시)
create function public.activity_is_open(aid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.eco_activities a
    where a.id = aid and a.visible
      and (a.recruit_end is null or (now() at time zone 'Asia/Seoul')::date <= a.recruit_end)
  )
$$;

-- 모임장이 고르는 활동은 진행 중인 것만(ACTIVITY_CLOSED). 비우기(null)·운영자의 삭제 set null은 통과
create function public.groups_activity_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.activity_id is not null and new.activity_id is distinct from old.activity_id
     and not public.activity_is_open(new.activity_id) then
    raise exception 'ACTIVITY_CLOSED';
  end if;
  return new;
end $$;
create trigger groups_activity_guard before update of activity_id on public.groups
  for each row execute function public.groups_activity_guard();

-- "신청했어요" 기록: 진행 중 활동만, 시각은 서버, group_id는 내가 멤버인 모임만(아니면 비움).
-- 운영자의 확인(confirmed_at·confirm_method) 수정은 이 트리거를 타지 않는다(insert만)
create function public.eco_participations_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then
    if not public.activity_is_open(new.activity_id) then raise exception 'ACTIVITY_CLOSED'; end if;
    new.applied_at := now();
    new.confirmed_at := null;
    new.confirm_method := null;
    if new.group_id is not null and not exists (
      select 1 from public.group_members where group_id = new.group_id and user_id = new.user_id) then
      new.group_id := null;
    end if;
  end if;
  return new;
end $$;
create trigger eco_participations_guard before insert on public.eco_participations
  for each row execute function public.eco_participations_guard();

-- 활동별 "신청했어요" 수(M-C-03 "18/20"). 다른 사람의 행은 RLS로 못 읽으므로 개수만 돌려준다
create function public.activity_applied_counts(ids uuid[]) returns table (activity_id uuid, applied_count int)
language sql stable security definer set search_path = '' as $$
  select p.activity_id, count(*)::int from public.eco_participations p
  where p.activity_id = any(ids) group by p.activity_id
$$;

-- "우리 모임 N명 참여 예정": 그 모임에서 "신청했어요"라고 답한 지금 멤버 수 + 프로필 최대 3명(최근 순).
-- 그 모임을 읽을 수 있는 사람만(숨긴 모임은 멤버·운영자)
create function public.activity_going_count(p_activity_id uuid, p_group_id uuid)
returns table (going_count int, sample_user_ids uuid[])
language sql stable security definer set search_path = '' as $$
  select count(*)::int, (array_agg(p.user_id order by p.applied_at desc))[1:3]
  from public.eco_participations p
  join public.group_members m on m.group_id = p.group_id and m.user_id = p.user_id
  where p.activity_id = p_activity_id and p.group_id = p_group_id and public.can_read_group(p_group_id)
$$;

revoke execute on function public.activity_is_open(uuid), public.groups_activity_guard(), public.eco_participations_guard(),
  public.activity_applied_counts(uuid[]), public.activity_going_count(uuid, uuid) from public, anon, authenticated;
grant execute on function public.activity_is_open(uuid), public.activity_applied_counts(uuid[]),
  public.activity_going_count(uuid, uuid) to authenticated;

revoke all on public.eco_activities, public.eco_participations from anon;
revoke insert, update on public.eco_participations from authenticated;
grant insert (activity_id, user_id, group_id) on public.eco_participations to authenticated;
grant update (confirmed_at, confirm_method) on public.eco_participations to authenticated; -- 운영자만(정책)

alter table public.eco_activities enable row level security;
alter table public.eco_participations enable row level security;

create policy eco_activities_read on public.eco_activities for select to authenticated
  using (visible or (select public.is_admin()));
create policy eco_activities_admin on public.eco_activities for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy eco_participations_read on public.eco_participations for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy eco_participations_insert on public.eco_participations for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy eco_participations_delete on public.eco_participations for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy eco_participations_admin_update on public.eco_participations for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
