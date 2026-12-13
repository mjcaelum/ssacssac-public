-- QA 정적 대조(기준 커밋 06f1b96) 결함 수정. _workspace/QA_fix_backend-dev_notes.md 참고.

-- 1) 게시물 수정 태그(리더 발견, seed-forest-domain 7장 "식물을 바꾸면 태그도 새 식물을 따른다").
--    전: 식물이 삭제돼 plant_id가 null인 글을 다른 직접 입력 이름으로 바꾸면 plant_id null→null을 "식물 그대로"로 보고
--    옛 seed_season_id로 되돌렸다. 후: plant_id가 null인 수정에서는 클라이언트가 seed_season_id를 null로 보낸 것만 받는다
--    (updatePost는 직접 입력으로 바꿀 때만 null을 보낸다). 식물 삭제(FK set null)는 seed_season_id를 건드리지 않으므로 태그가 남는다.
--    다른 값(남의 시즌 등)은 여전히 옛 값으로 되돌린다.
create or replace function public.posts_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  pl public.plants;
  st date;
begin
  if tg_op = 'INSERT' or new.photo_paths is distinct from old.photo_paths then
    if exists (select 1 from unnest(new.photo_paths) x
               where x not like 'users/' || new.user_id || '/posts/%'
                  or x like '%..%' or cardinality(string_to_array(x, '/')) <> 4) then
      raise exception 'INVALID_PHOTO' using errcode = 'P0001';
    end if;
  end if;

  if new.plant_id is not null and (tg_op = 'INSERT' or new.plant_id is distinct from old.plant_id) then
    select * into pl from public.plants where id = new.plant_id;
    if pl.user_id is distinct from new.user_id then
      raise exception 'NOT_FOUND' using errcode = 'P0001';
    end if;
    new.seed_season_id := null;
    if pl.seed_season_id is not null then
      select start_date into st from public.seasons where id = pl.seed_season_id;
      if ((new.created_at at time zone 'Asia/Seoul')::date - st) between 0 and 55 then
        new.seed_season_id := pl.seed_season_id;
      end if;
    end if;
  elsif tg_op = 'INSERT' then
    new.seed_season_id := null;
  elsif new.plant_id is not null or new.seed_season_id is not null then
    new.seed_season_id := old.seed_season_id;
  end if;
  return new;
end $$;

-- 2) 배송 단계 되돌리기(architect 발견, 02-contracts A-DL-01 "뒤 단계 *_at만 비움").
--    전: received → shipped로 되돌리면 shipped_at을 지금으로 다시 찍어 "7일 지남"이 0일부터 다시 셌다(preparing_at도 같음).
--    후: 도착한 단계의 시각은 이미 있으면 지킨다. 앞으로 갈 때는 그 시각이 비어 있으므로(뒤로 갈 때 비움) 지금이 찍힌다.
create or replace function public.on_application_stage_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r int;
begin
  if new.stage is not distinct from old.stage then
    return new;
  end if;
  r := array_position(array['confirmed','preparing','shipped','received'], new.stage);
  new.preparing_at := case when r < 2 then null else coalesce(old.preparing_at, case when r = 2 then now() end) end;
  new.shipped_at := case when r < 3 then null else coalesce(old.shipped_at, case when r = 3 then now() end) end;
  new.received_at := case when r < 4 then null else coalesce(old.received_at, now()) end;
  if new.user_id is not null and new.user_id is distinct from auth.uid() then
    insert into public.notifications (user_id, type, stage) values (new.user_id, 'delivery', new.stage);
  end if;
  return new;
end $$;

-- 3) 식물 10개 제한 동시 추가(QA M2 F10): 사용자 단위 잠금 뒤에 센다.
create or replace function public.plants_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and coalesce(current_setting('app.skip_plant_limit', true), '') <> 'on' then
    perform pg_advisory_xact_lock(hashtextextended('plants:' || new.user_id::text, 0));
    if (select count(*) from public.plants where user_id = new.user_id) >= 10 then
      raise exception 'PLANT_LIMIT' using errcode = 'P0001';
    end if;
  end if;
  if new.seed_season_id is not null
     and (tg_op = 'INSERT' or new.seed_season_id is distinct from old.seed_season_id)
     and not exists (select 1 from public.applications a
                     where a.user_id = new.user_id and a.season_id = new.seed_season_id) then
    raise exception 'NOT_SEED_APPLICANT' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- 4) 물 기록 미래 날짜(QA M2 F6): API로 바로 넣어도 오늘(서울) 이후 날짜는 막는다.
drop policy watering_logs_insert on public.watering_logs;
create policy watering_logs_insert on public.watering_logs for insert to authenticated
  with check (
    watered_on <= (now() at time zone 'Asia/Seoul')::date
    and exists (select 1 from public.plants p where p.id = plant_id and p.user_id = (select auth.uid()))
  );

-- 5) 시드 식물 source(QA M2 F4): 농사로 시드 14종은 'public'. 원격은 2026-11-23 조회 때 이미 public(14행)이라
--    이 문장은 바뀌는 행이 없다. 시드를 'admin' 기본값으로 다시 넣은 환경을 고치려고 남긴다.
--    (시드 CSV의 source 열은 농사로 URL이라 DB source에 그대로 넣으면 check 위반. 적재 때 source = 'public'으로 넣는다)
update public.plant_species set source = 'public'
  where source <> 'public'
    and name in ('관음죽','금전수','몬스테라','벤자민고무나무','산세베리아','스킨답서스','아글라오네마',
                 '아이비','인도고무나무','접란','테이블야자','행운목','호야','홍콩야자');

revoke execute on function public.posts_guard(), public.on_application_stage_change(), public.plants_guard()
  from public, anon, authenticated;
