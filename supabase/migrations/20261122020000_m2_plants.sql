-- M2 관리: 식물 10개·씨앗 토글 DB 검사, 물 기록이 바뀌면 미룬 날 지움, 식물 정보 출처, 사진 버킷 한도.

-- A-CT-03 시안의 "공공 / 직접" 배지. 시드(integration-dev)는 'public', 운영자 화면에서 만든 것은 'admin'.
alter table public.plant_species
  add column source text not null default 'admin' check (source in ('public', 'admin'));

-- 식물 추가·수정 검사. Server Action도 같은 검사를 하지만, API로 바로 쓰는 경우를 DB가 막는다.
-- 1) 사용자당 10개(05 Q11: 받았어요 씨앗은 예외 → mark_received가 app.skip_plant_limit을 켠다)
-- 2) seed_season_id를 새로 넣거나 바꾸면 그 시즌 신청 명단에 본인이 있어야 한다
create function public.plants_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and coalesce(current_setting('app.skip_plant_limit', true), '') <> 'on'
     and (select count(*) from public.plants where user_id = new.user_id) >= 10 then
    raise exception 'PLANT_LIMIT' using errcode = 'P0001';
  end if;
  if new.seed_season_id is not null
     and (tg_op = 'INSERT' or new.seed_season_id is distinct from old.seed_season_id)
     and not exists (select 1 from public.applications a
                     where a.user_id = new.user_id and a.season_id = new.seed_season_id) then
    raise exception 'NOT_SEED_APPLICANT' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger plants_guard before insert or update of seed_season_id on public.plants
  for each row execute function public.plants_guard();

-- 물 기록이 바뀌면(물 줬어요·지난 기록 추가·삭제) "아직 축축해요"로 미룬 날을 지운다(02-contracts M-MG-02).
create function public.on_watering_change() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.plants set snoozed_to = null
    where id = coalesce(new.plant_id, old.plant_id) and snoozed_to is not null;
  return null;
end $$;

create trigger watering_logs_change after insert or delete on public.watering_logs
  for each row execute function public.on_watering_change();

-- 받았어요: 식물 10개 제한 예외(트랜잭션 안에서만 켜짐). 나머지는 m1_delivery와 같다.
create or replace function public.mark_received() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  app public.applications;
  sp public.plant_species;
  today date := (now() at time zone 'Asia/Seoul')::date;
  pid uuid;
begin
  select a.* into app from public.applications a join public.seasons s on s.id = a.season_id
    where a.user_id = auth.uid() and today between s.recruit_start and s.start_date + 55
    for update of a;
  if not found then
    raise exception 'NO_APPLICATION' using errcode = 'P0001';
  end if;
  if app.stage <> 'shipped' then
    raise exception 'NOT_SHIPPED' using errcode = 'P0001';
  end if;
  select p.* into sp from public.plant_species p
    where p.id = coalesce(app.species_id, (select s.species_id from public.seasons s where s.id = app.season_id));
  update public.applications set stage = 'received' where id = app.id;
  perform set_config('app.skip_plant_limit', 'on', true);
  insert into public.plants (user_id, nickname, species_id, location, started_on, seed_season_id)
    values (app.user_id, left(sp.name, 12), sp.id, 'indoor', today, app.season_id)
    returning id into pid;
  perform set_config('app.skip_plant_limit', '', true);
  return pid;
end $$;

revoke execute on function public.plants_guard(), public.on_watering_change() from public, anon, authenticated;

-- 사진: 브라우저가 긴 변 1600px JPEG로 줄여 올린다. 운영자 그림은 PNG·WebP도 받는다. 5MB (Claude 결정, lib/domain/constants UPLOAD_MAX_BYTES)
update storage.buckets
  set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
  where id = 'images';
