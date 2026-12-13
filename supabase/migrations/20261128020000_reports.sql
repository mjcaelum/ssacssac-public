-- v1.6 신고(설계서 9장 M-C-07, 01-erd 6장)와 피드 기록 숨기기(posts.hidden_at, A-FD-01).

-- ── posts.hidden_at: 운영자가 숨긴 기록은 작성자와 운영자만 본다(RLS로 막는다) ──
alter table public.posts add column hidden_at timestamptz;
-- 사용자 update 열 권한에 hidden_at은 넣지 않는다(작성자가 스스로 풀 수 없음). 숨기기 동작은 V6-13에서 운영자용으로.

drop policy posts_read on public.posts;
create policy posts_read on public.posts for select to authenticated
  using ((not is_private and hidden_at is null) or user_id = (select auth.uid()) or (select public.is_admin()));

-- ── reports ──
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('group', 'group_post', 'post')),
  target_id uuid not null,
  group_id uuid references public.groups (id) on delete cascade,
  reason text not null check (reason in ('ad', 'abuse', 'obscene', 'privacy', 'off_topic', 'etc')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  unique (reporter_id, target_type, target_id)
);
create index reports_target_idx on public.reports (target_type, target_id);
create index reports_group_idx on public.reports (group_id);

-- 신고 검사: 대상이 있고 내가 볼 수 있어야(NOT_FOUND), 내 것은 안 됨(INVALID_INPUT). group_id는 여기서 정한다
create function public.reports_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid; gid uuid;
begin
  if new.target_type = 'group' then
    select leader_id, id into owner, gid from public.groups where id = new.target_id;
    if gid is null or not public.can_read_group(gid) then raise exception 'NOT_FOUND'; end if;
  elsif new.target_type = 'group_post' then
    select user_id, group_id into owner, gid from public.group_posts where id = new.target_id;
    if gid is null or not public.can_read_group(gid) then raise exception 'NOT_FOUND'; end if;
  else
    select user_id into owner from public.posts
      where id = new.target_id and ((not is_private and hidden_at is null) or user_id = new.reporter_id);
    if owner is null then raise exception 'NOT_FOUND'; end if;
    gid := null;
  end if;
  if owner = new.reporter_id then raise exception 'INVALID_INPUT'; end if;
  new.group_id := gid;
  new.resolved_at := null;
  new.created_at := now();
  return new;
end $$;
create trigger reports_guard before insert on public.reports
  for each row execute function public.reports_guard();

-- 피드 기록을 지우면 그 신고도 지운다(post는 FK가 없어 트리거로). 모임·모임 글 신고는 모임 삭제 때 group_id cascade
create function public.on_post_delete_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.reports where target_type = 'post' and target_id = old.id;
  return old;
end $$;
create trigger posts_delete_reports after delete on public.posts
  for each row execute function public.on_post_delete_reports();

create function public.on_group_post_delete_reports() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.reports where target_type = 'group_post' and target_id = old.id;
  return old;
end $$;
create trigger group_posts_delete_reports after delete on public.group_posts
  for each row execute function public.on_group_post_delete_reports();

revoke execute on function public.reports_guard(), public.on_post_delete_reports(), public.on_group_post_delete_reports()
  from public, anon, authenticated;

revoke all on public.reports from anon;
revoke insert, update, delete on public.reports from authenticated;
grant insert (reporter_id, target_type, target_id, reason) on public.reports to authenticated;
grant update (resolved_at) on public.reports to authenticated; -- 운영자만(정책)

alter table public.reports enable row level security;
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = (select auth.uid()));
create policy reports_admin_read on public.reports for select to authenticated
  using ((select public.is_admin()));
create policy reports_admin_update on public.reports for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
