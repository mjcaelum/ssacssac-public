-- 로그인 변경(mj 결정 2026-11-25): 카카오에서 전화번호를 받지 않고, M-LG-04에서 사용자가 넣은 이름·전화번호로
-- 진행 중 시즌 신청 명단과 연결한다. 01-erd 2026-11-25.

-- ── profiles: 신청 입력(이름·번호·동의 시각) ──
-- 예전 카카오 번호는 동의 시각이 없어 아래 check를 못 지키고, 새 방식의 동의를 받은 값도 아니다(시험 DB).
update public.profiles set phone = null where phone is not null;

alter table public.profiles
  add column applicant_name text check (char_length(applicant_name) between 1 and 30),
  add column applicant_agreed_at timestamptz,
  add constraint profiles_applicant_all_or_none check (
    (applicant_name is null) = (phone is null) and (phone is null) = (applicant_agreed_at is null)
  );

-- 세 열은 사용자 세션으로 본인 것도 읽지 못한다. 본인 화면은 서버가 service role로 읽는다.
revoke select on public.profiles from anon, authenticated;
grant select (id, nickname, avatar_path, region_code, intro_seen_at, created_at, push_water, push_delivery, water_push_sent_on)
  on public.profiles to authenticated;

-- ── applications: 한 계정은 한 시즌에 신청 한 건 ──
create unique index applications_season_user_key on public.applications (season_id, user_id) where user_id is not null;

-- ── 매칭: 이름(앞뒤 공백 뺀 그대로) + 숫자만 번호가 둘 다 같아야 한다 ──

-- 본인 또는 service role. 진행 중 시즌(서울 오늘 ∈ [recruit_start, start_date+55])에서 찾는다.
drop function public.match_application(uuid);
create function public.match_application(uid uuid) returns text
language plpgsql security definer set search_path = '' as $$
declare
  p_name text;
  p_phone text;
  sid uuid;
  app_id uuid;
  app_user uuid;
begin
  if uid is distinct from auth.uid() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  select applicant_name, phone into p_name, p_phone
    from public.profiles where id = uid and applicant_agreed_at is not null;
  if p_phone is null then return 'NO_INPUT'; end if;

  select s.id into sid from public.seasons s
    where (now() at time zone 'Asia/Seoul')::date between s.recruit_start and s.start_date + 55;
  if sid is null then return 'NOT_FOUND'; end if;

  if exists (select 1 from public.applications where season_id = sid and user_id = uid) then
    return 'ALREADY_MINE';
  end if;

  -- (season, phone) unique라 많아야 한 행. 잠근 뒤 user_id를 다시 본다(두 계정이 동시에 넣어도 하나만 연결)
  select a.id, a.user_id into app_id, app_user from public.applications a
    where a.season_id = sid and a.phone = p_phone and btrim(a.name) = p_name
    for update;
  if app_id is null then return 'NOT_FOUND'; end if;
  if app_user = uid then return 'ALREADY_MINE'; end if;
  if app_user is not null then return 'ALREADY_LINKED'; end if;

  update public.applications set user_id = uid where id = app_id;
  return 'LINKED';
end $$;

-- 운영자 또는 service role. 그 시즌의 연결 안 된 행마다 맞는 계정을 찾아 연결(시즌 단계는 보지 않는다).
-- 같은 이름·번호 계정이 여럿이면 동의가 가장 이른 계정, 그 시즌에 이미 연결된 계정은 뺀다.
create or replace function public.match_applications_for_season(sid uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.applications a set user_id = m.pid
  from (
    select distinct on (x.id) x.id as aid, p.id as pid
    from public.applications x
    join public.profiles p on p.phone = x.phone and p.applicant_name = btrim(x.name)
    where x.season_id = sid and x.user_id is null and p.applicant_agreed_at is not null
      and not exists (select 1 from public.applications y where y.season_id = sid and y.user_id = p.id)
    order by x.id, p.applicant_agreed_at, p.id
  ) m
  where a.id = m.aid and a.user_id is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- A-AP-01 "연결 풀기". 운영자만. 연결된 계정의 입력값도 지운다(남기면 다음 매칭에 같은 계정이 다시 붙는다).
-- 배송 단계·*_at·씨앗 식물은 그대로. 끝에 재매칭해 같은 이름·번호를 넣어 둔 다른 계정을 바로 연결한다.
create function public.unlink_application(app_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  sid uuid;
  linked uuid;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select season_id, user_id into sid, linked from public.applications where id = app_id for update;
  if sid is null then
    raise exception 'not found' using errcode = 'P0002';
  end if;
  if linked is null then return; end if;

  update public.profiles set phone = null, applicant_name = null, applicant_agreed_at = null where id = linked;
  update public.applications set user_id = null where id = app_id;
  perform public.match_applications_for_season(sid);
end $$;

revoke execute on function public.match_application(uuid), public.match_applications_for_season(uuid),
  public.unlink_application(uuid) from public, anon, authenticated;
grant execute on function public.match_application(uuid), public.match_applications_for_season(uuid),
  public.unlink_application(uuid) to authenticated;
