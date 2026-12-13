-- 씨앗 토글 잠금(mj 결정 2026-11-23): 식물의 seed_season_id가 한 번 채워지면 비우거나 다른 시즌으로 바꿀 수 없다.
-- 예외: 시즌이 지워져 FK(on delete set null)가 비우는 경우. 그 갱신이 도는 때(seasons의 AFTER DELETE RI 트리거)에는
-- 옛 시즌 행이 이미 없으므로 "옛 시즌이 아직 있으면 거절"로 구별한다. 사용자는 seasons를 지울 수 없어(RLS 운영자만)
-- 이 예외로 잠금을 풀 수 없다. 나머지(10개 제한, 신청자 검사)는 20261123000000_qa_fixes 그대로.
create or replace function public.plants_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and coalesce(current_setting('app.skip_plant_limit', true), '') <> 'on' then
    perform pg_advisory_xact_lock(hashtextextended('plants:' || new.user_id::text, 0));
    if (select count(*) from public.plants where user_id = new.user_id) >= 10 then
      raise exception 'PLANT_LIMIT' using errcode = 'P0001';
    end if;
  end if;
  if tg_op = 'UPDATE' and old.seed_season_id is not null
     and new.seed_season_id is distinct from old.seed_season_id
     and exists (select 1 from public.seasons s where s.id = old.seed_season_id) then
    raise exception 'SEED_LOCKED' using errcode = 'P0001';
  end if;
  if new.seed_season_id is not null
     and (tg_op = 'INSERT' or new.seed_season_id is distinct from old.seed_season_id)
     and not exists (select 1 from public.applications a
                     where a.user_id = new.user_id and a.season_id = new.seed_season_id) then
    raise exception 'NOT_SEED_APPLICANT' using errcode = 'P0001';
  end if;
  return new;
end $$;

revoke execute on function public.plants_guard() from public, anon, authenticated;
