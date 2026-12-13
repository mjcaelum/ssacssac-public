-- 내 식물끼리는 같은 별명을 쓸 수 없다(mj 결정 2026-11-24). 받았어요로 생기는 씨앗 이름이 겹치면 번호를 붙인다.

-- 그 사용자 식물에 없는 별명을 돌려준다. left(base, 12)가 비어 있으면 그대로, 아니면 "이름 2", "이름 3"...(전체 12자 이하)
create function public.free_plant_nickname(uid uuid, base text) returns text
language plpgsql stable set search_path = '' as $$
declare
  cand text := left(base, 12);
  n int := 2;
begin
  while exists (select 1 from public.plants where user_id = uid and nickname = cand) loop
    cand := left(base, 12 - char_length(' ' || n)) || ' ' || n;
    n := n + 1;
  end loop;
  return cand;
end $$;

revoke execute on function public.free_plant_nickname(uuid, text) from public, anon, authenticated;

-- 이미 겹친 식물 정리: 같은 (user_id, nickname)에서 가장 먼저 만든 것은 두고, 나머지는 만든 순서대로 이름만 바꾼다(지우지 않는다).
-- 한 건씩 바꿔야 다음 건이 앞에서 바꾼 이름을 본다.
do $$
declare
  r record;
begin
  for r in
    select id, user_id, nickname from (
      select id, user_id, nickname, created_at,
             row_number() over (partition by user_id, nickname order by created_at, id) as rn
        from public.plants
    ) d where rn > 1 order by created_at, id
  loop
    update public.plants set nickname = public.free_plant_nickname(r.user_id, r.nickname) where id = r.id;
  end loop;
end $$;

create unique index plants_user_nickname_key on public.plants (user_id, nickname);

-- 받았어요: 20261122020000_m2_plants와 같고, 별명만 겹치지 않게 free_plant_nickname으로 정한다.
-- create or replace라 실행 권한(m1_delivery: authenticated만)은 그대로 남는다.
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
    values (app.user_id, public.free_plant_nickname(app.user_id, sp.name), sp.id, 'indoor', today, app.season_id)
    returning id into pid;
  perform set_config('app.skip_plant_limit', '', true);
  return pid;
end $$;
