-- 싹싹레터 숙제(이번 주 할 일) 체크(LETTER-CHECK, mj 요청 2026-12-09. 05-open-questions Q13 뒤집음).
-- 사용자가 스스로 표시하는 것일 뿐: 본인만 보고 본인만 바꾼다. 운영자·다른 사용자는 읽지 못한다.
-- 점수·배지·알림·통계 없음(이 테이블을 세는 함수·뷰·트리거를 만들지 않는다).
-- 행이 있으면 체크됨, 지우면 해제. item_index는 그 주 season_weeks.guide_todos 배열의 순서(0부터).

create table public.letter_checks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  season_id uuid not null references public.seasons (id) on delete cascade,
  week smallint not null check (week between 1 and 8),
  item_index smallint not null check (item_index between 0 and 2), -- guide_todos 3줄 이하(GUIDE_TODOS_MAX)
  created_at timestamptz not null default now(),
  primary key (user_id, season_id, week, item_index)
);

-- 운영자가 할 일을 바꿀 때 시즌·주차로 지우는 트리거용, 시즌 삭제 cascade용
create index letter_checks_season_week_idx on public.letter_checks (season_id, week);

alter table public.letter_checks enable row level security;

create policy letter_checks_select on public.letter_checks for select to authenticated
  using (user_id = (select auth.uid()));
-- 넣기: 본인 행 + 그 주 할 일 범위 안 + 그 시즌 씨앗 식물이 있는 사람만.
-- (진행 중 시즌인지는 서버 setLetterCheck가 본다. 범위 확인을 DB에도 둬서 API로 직접 넣어도 어긋난 행이 생기지 않게)
create policy letter_checks_insert on public.letter_checks for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.season_weeks w
      where w.season_id = letter_checks.season_id and w.week = letter_checks.week
        and letter_checks.item_index < cardinality(w.guide_todos)
    )
    and exists (
      select 1 from public.plants p
      where p.user_id = (select auth.uid()) and p.seed_season_id = letter_checks.season_id
    )
  );
create policy letter_checks_delete on public.letter_checks for delete to authenticated
  using (user_id = (select auth.uid()));

-- update 없음. created_at은 서버 기본값만
revoke all on public.letter_checks from anon;
revoke update on public.letter_checks from authenticated;
revoke insert on public.letter_checks from authenticated;
grant insert (user_id, season_id, week, item_index) on public.letter_checks to authenticated;

-- 운영자가 그 주 할 일 목록을 바꾸면(saveGuideWeek upsert의 update 경로) 그 시즌·주차의 체크를 모두 지운다.
-- 순서 기준이라 할 일이 바뀌면 체크가 엉뚱한 줄에 붙기 때문. 제목·본문·인사만 바뀌면 그대로 둔다(WHEN 조건).
-- 운영자 세션 RLS로는 남의 행을 지울 수 없으므로 security definer 트리거 함수로 둔다. 트리거는 guide_todos가
-- 실제로 바뀐 update에서만 돌고 지우는 범위가 그 시즌·주차로 고정이라, 호출자에게 다른 권한이 새지 않는다.
-- (서버 동작에서 서비스 롤로 지우는 방식보다 SQL 콘솔·시드 스크립트로 바꿀 때도 같이 맞는다)
create function public.clear_letter_checks_on_todos_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.letter_checks
  where season_id = new.season_id and week = new.week;
  return null;
end;
$$;

revoke execute on function public.clear_letter_checks_on_todos_change() from public, anon, authenticated;

create trigger season_weeks_clear_letter_checks
  after update of guide_todos on public.season_weeks
  for each row
  when (old.guide_todos is distinct from new.guide_todos)
  execute function public.clear_letter_checks_on_todos_change();
