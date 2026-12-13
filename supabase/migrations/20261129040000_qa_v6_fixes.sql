-- QA V6 정적 대조 수정(_workspace/QA_V6_groups_report.md F1·F2·F7, QA_V6_admin_report.md F3). 함수·정책·제약만 바꾼다.

-- ── 그룹 F1: 닫은 모임 정리를 두 단계로(파일을 먼저 지우고, 성공한 모임만 행을 지운다) ──
drop function public.purge_closed_groups();

-- 정리 대상(닫은 지 7일 지남) 모임마다 지울 Storage 경로(커버 + 글 사진). 읽기만 한다
create function public.closed_groups_due() returns table (group_id uuid, paths text[])
language sql stable security definer set search_path = '' as $$
  select g.id,
    array_remove(array[g.cover_path] || coalesce((select array_agg(x) from public.group_posts p, unnest(p.photo_paths) x where p.group_id = g.id), '{}'), null)
  from public.groups g
  where g.status = 'closed' and g.closed_at < now() - interval '7 days'
$$;

-- 그 모임 하나를 지운다(cascade로 글·댓글·멤버·게시판·알림·신고). 아직 대상이 아니면 false
create function public.purge_closed_group(gid uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.groups where id = gid and status = 'closed' and closed_at < now() - interval '7 days';
  return found;
end $$;

revoke execute on function public.closed_groups_due(), public.purge_closed_group(uuid) from public, anon, authenticated;
grant execute on function public.closed_groups_due(), public.purge_closed_group(uuid) to service_role;

-- ── 그룹 F2: 닫힌 모임은 읽기 전용. 글·댓글 삭제, 응원 취소도 막는다(운영자는 됨, 모임 삭제 cascade는 RLS를 타지 않는다) ──
create function public.is_group_open(gid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.groups where id = gid and status = 'open')
$$;
create function public.group_post_open(pid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.group_posts p join public.groups g on g.id = p.group_id where p.id = pid and g.status = 'open')
$$;
revoke execute on function public.is_group_open(uuid), public.group_post_open(uuid) from public, anon;
grant execute on function public.is_group_open(uuid), public.group_post_open(uuid) to authenticated;

drop policy group_posts_delete on public.group_posts;
create policy group_posts_delete on public.group_posts for delete to authenticated
  using ((select public.is_admin())
    or ((user_id = (select auth.uid()) or public.is_group_leader(group_id)) and public.is_group_open(group_id)));

drop policy group_post_cheers_delete on public.group_post_cheers;
create policy group_post_cheers_delete on public.group_post_cheers for delete to authenticated
  using (user_id = (select auth.uid()) and public.group_post_open(post_id));

drop policy group_comments_delete on public.group_comments;
create policy group_comments_delete on public.group_comments for delete to authenticated
  using ((select public.is_admin())
    or (public.group_post_open(post_id)
        and (user_id = (select auth.uid())
             or exists (select 1 from public.group_posts p where p.id = post_id and public.is_group_leader(p.group_id)))));

-- ── 그룹 F7: 다른 사람의 last_seen_at(그 모임을 마지막으로 연 시각)은 읽히지 않게. 홈 "새 글 N"은 my_groups(definer)가 센다 ──
revoke select on public.group_members from authenticated;
grant select (group_id, user_id, joined_at) on public.group_members to authenticated;

-- ── 운영자 F3: CSV로 새로 만든 확인 행은 applied_at(자기 신고 시각)이 비어 있다. 확인 취소하면 서버가 그 행을 지운다 ──
alter table public.eco_participations alter column applied_at drop not null;

-- "신청했어요" 수(M-C-03)는 자기 신고한 사람만
create or replace function public.activity_applied_counts(ids uuid[]) returns table (activity_id uuid, applied_count int)
language sql stable security definer set search_path = '' as $$
  select p.activity_id, count(*)::int from public.eco_participations p
  where p.activity_id = any(ids) and p.applied_at is not null group by p.activity_id
$$;

create or replace function public.activity_going_count(p_activity_id uuid, p_group_id uuid)
returns table (going_count int, sample_user_ids uuid[])
language sql stable security definer set search_path = '' as $$
  select count(*)::int, (array_agg(p.user_id order by p.applied_at desc))[1:3]
  from public.eco_participations p
  join public.group_members m on m.group_id = p.group_id and m.user_id = p.user_id
  where p.activity_id = p_activity_id and p.group_id = p_group_id and p.applied_at is not null and public.can_read_group(p_group_id)
$$;

-- "신청했어요": 행이 없으면 만들고(트리거가 진행 중·모임 검사), CSV로 먼저 확인된 행이면 applied_at만 채운다
create function public.mark_activity_applied(aid uuid, gid uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'UNAUTHENTICATED'; end if;
  if not public.activity_is_open(aid) then raise exception 'ACTIVITY_CLOSED'; end if;
  if gid is not null and not exists (select 1 from public.group_members where group_id = gid and user_id = uid) then gid := null; end if;
  insert into public.eco_participations (activity_id, user_id, group_id, applied_at) values (aid, uid, gid, now())
  on conflict (activity_id, user_id) do update
    set applied_at = coalesce(public.eco_participations.applied_at, excluded.applied_at),
        group_id = coalesce(public.eco_participations.group_id, excluded.group_id);
end $$;
revoke execute on function public.mark_activity_applied(uuid, uuid) from public, anon;
grant execute on function public.mark_activity_applied(uuid, uuid) to authenticated;

-- CSV(service role) 행은 applied_at을 그대로(비움) 둔다. 사용자 insert는 지금 시각
create or replace function public.eco_participations_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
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
