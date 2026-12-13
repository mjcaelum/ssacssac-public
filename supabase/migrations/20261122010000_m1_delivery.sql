-- M1 로그인·배송: 받았어요 RPC, 배송 단계 시각·알림 트리거.

-- 배송 단계가 바뀌면 단계 시각을 맞추고(뒤로 고치면 뒤 단계 시각을 비운다) 본인에게 알림을 만든다.
-- 참여자 본인의 받았어요(auth.uid() = user_id)는 알림을 만들지 않는다.
create function public.on_application_stage_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare r int;
begin
  if new.stage is not distinct from old.stage then
    return new;
  end if;
  r := array_position(array['confirmed','preparing','shipped','received'], new.stage);
  new.preparing_at := case when r < 2 then null when r = 2 then now() else old.preparing_at end;
  new.shipped_at := case when r < 3 then null when r = 3 then now() else old.shipped_at end;
  new.received_at := case when r < 4 then null else now() end;
  if new.user_id is not null and new.user_id is distinct from auth.uid() then
    insert into public.notifications (user_id, type, stage) values (new.user_id, 'delivery', new.stage);
  end if;
  return new;
end $$;

create trigger applications_stage_change before update of stage on public.applications
  for each row execute function public.on_application_stage_change();

-- M-HM-04 받았어요: 진행 중 시즌의 내 신청 건(shipped) → received + 씨앗 식물 생성, 한 트랜잭션.
-- 식물 10개 제한은 적용하지 않는다(05 Q11). 새 식물 id를 돌려준다.
create function public.mark_received() returns uuid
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
  insert into public.plants (user_id, nickname, species_id, location, started_on, seed_season_id)
    values (app.user_id, left(sp.name, 12), sp.id, 'indoor', today, app.season_id)
    returning id into pid;
  return pid;
end $$;

revoke execute on function public.on_application_stage_change(), public.mark_received() from public, anon, authenticated;
grant execute on function public.mark_received() to authenticated;
