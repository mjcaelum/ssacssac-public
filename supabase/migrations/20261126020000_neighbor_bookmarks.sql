-- 이웃 북마크(mj 결정 2026-11-26, 설계서 8장, 01-erd neighbor_bookmarks·bookmarked_neighbors).
-- 북마크는 나만 본다: 상대는 행을 읽을 수 없고, 알림 트리거도 북마크된 수를 세는 함수·뷰도 없다.

create table public.neighbor_bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, target_id),
  constraint neighbor_bookmarks_not_self check (user_id <> target_id)
);

-- 상대가 탈퇴할 때 cascade 삭제용
create index neighbor_bookmarks_target_idx on public.neighbor_bookmarks (target_id);

alter table public.neighbor_bookmarks enable row level security;

create policy neighbor_bookmarks_select on public.neighbor_bookmarks for select to authenticated
  using (user_id = (select auth.uid()));
create policy neighbor_bookmarks_insert on public.neighbor_bookmarks for insert to authenticated
  with check (user_id = (select auth.uid()) and target_id <> (select auth.uid()));
create policy neighbor_bookmarks_delete on public.neighbor_bookmarks for delete to authenticated
  using (user_id = (select auth.uid()));

-- update 없음. created_at은 서버 기본값만
revoke all on public.neighbor_bookmarks from anon;
revoke update on public.neighbor_bookmarks from authenticated;
revoke insert on public.neighbor_bookmarks from authenticated;
grant insert (user_id, target_id) on public.neighbor_bookmarks to authenticated;

-- M-MY-05 목록: 내가 북마크한 이웃, 그 사람의 가장 최근 공개 글 시각 순(글 없으면 맨 아래).
-- keyset 커서: (p_after_at, p_after_id) = 앞 쪽 마지막 줄. p_after_at null + p_after_id = 글 없는 구간 안.
-- auth.uid()만 쓰므로 다른 사람의 북마크는 돌려주지 않는다.
create function public.bookmarked_neighbors(
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_limit int default 21
) returns table (id uuid, nickname text, avatar_path text, last_post_at timestamptz, participating boolean)
language sql stable security definer set search_path = '' as $$
  with b as (
    select p.id, p.nickname, p.avatar_path,
      (select max(po.created_at) from public.posts po where po.user_id = p.id and po.is_private = false) as last_post_at
    from public.neighbor_bookmarks nb
    join public.profiles p on p.id = nb.target_id
    where nb.user_id = auth.uid()
  )
  select b.id, b.nickname, b.avatar_path, b.last_post_at, public.is_current_participant(b.id)
  from b
  where p_after_id is null
     or (p_after_at is not null
         and (b.last_post_at is null or b.last_post_at < p_after_at or (b.last_post_at = p_after_at and b.id < p_after_id)))
     or (p_after_at is null and b.last_post_at is null and b.id < p_after_id)
  order by b.last_post_at desc nulls last, b.id desc
  limit least(greatest(coalesce(p_limit, 21), 1), 51)
$$;

revoke execute on function public.bookmarked_neighbors(timestamptz, uuid, int) from public, anon, authenticated;
grant execute on function public.bookmarked_neighbors(timestamptz, uuid, int) to authenticated;
