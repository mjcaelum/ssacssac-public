-- 씨앗의 숲 1차 스키마. 기준: docs/dev/01-erd.md
-- "서울 오늘" = (now() at time zone 'Asia/Seoul')::date

-- ───────────────────────── 테이블 ─────────────────────────

create table public.regions (
  code text primary key,
  sido text not null,
  sigungu text not null,
  nx smallint not null,
  ny smallint not null
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 12),
  avatar_path text,
  phone text check (phone ~ '^[0-9]{9,11}$'),
  region_code text references public.regions (code),
  intro_seen_at timestamptz,
  created_at timestamptz not null default now()
);
create index profiles_phone_idx on public.profiles (phone);

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.plant_species (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 20),
  image_path text,
  sunlight text,
  water_interval_days smallint not null check (water_interval_days between 1 and 60),
  soil text,
  temp_min numeric(4,1),
  temp_max numeric(4,1),
  winter_min numeric(4,1),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.seasons (
  id uuid primary key default gen_random_uuid(),
  number int not null unique check (number > 0),
  start_date date not null,
  species_id uuid not null references public.plant_species (id),
  recruit_start date not null,
  recruit_end date not null,
  apply_url text not null,
  contact text,
  created_at timestamptz not null default now(),
  check (recruit_end >= recruit_start),
  -- 살아 있는 기간 [모집 시작, 8주차 마지막 날] 이 겹치지 않는다
  constraint seasons_no_overlap exclude using gist (daterange(recruit_start, start_date + 56) with &&)
);

create table public.season_weeks (
  season_id uuid not null references public.seasons (id) on delete cascade,
  week smallint not null check (week between 1 and 8),
  care_text text check (char_length(care_text) <= 60),
  write_hint text check (char_length(write_hint) <= 60),
  guide_title text check (char_length(guide_title) <= 30),
  guide_body text check (char_length(guide_body) <= 500),
  guide_todos text[] not null default '{}' check (cardinality(guide_todos) <= 3), -- 각 40자는 서버 검사
  updated_at timestamptz not null default now(),
  primary key (season_id, week)
);

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  season_id uuid not null references public.seasons (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30),
  phone text not null check (phone ~ '^[0-9]{9,11}$'),
  species_id uuid references public.plant_species (id),
  stage text not null default 'confirmed' check (stage in ('confirmed','preparing','shipped','received')),
  user_id uuid references public.profiles (id) on delete set null,
  applied_at timestamptz not null default now(),
  preparing_at timestamptz,
  shipped_at timestamptz,
  received_at timestamptz,
  created_at timestamptz not null default now(),
  unique (season_id, phone)
);
create index applications_season_stage_idx on public.applications (season_id, stage);
create index applications_user_idx on public.applications (user_id);

create table public.plants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 1 and 12),
  species_id uuid references public.plant_species (id) on delete set null,
  custom_species text check (char_length(custom_species) between 1 and 20),
  location text not null default 'indoor' check (location in ('indoor','window','veranda','outdoor')),
  water_interval_days smallint check (water_interval_days between 1 and 60),
  photo_path text,
  started_on date not null,
  seed_season_id uuid references public.seasons (id) on delete set null,
  snoozed_to date,
  created_at timestamptz not null default now(),
  check (species_id is not null or custom_species is not null),
  check (species_id is not null or water_interval_days is not null)
);
create index plants_user_idx on public.plants (user_id);
create index plants_seed_season_idx on public.plants (seed_season_id);

create table public.watering_logs (
  id uuid primary key default gen_random_uuid(),
  plant_id uuid not null references public.plants (id) on delete cascade,
  watered_on date not null,
  created_at timestamptz not null default now(),
  unique (plant_id, watered_on)
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  plant_id uuid references public.plants (id) on delete set null,
  plant_name text not null check (char_length(plant_name) between 1 and 20),
  species_label text check (char_length(species_label) <= 20),
  body text not null default '' check (char_length(body) <= 500),
  photo_paths text[] not null check (cardinality(photo_paths) between 1 and 4),
  is_private boolean not null default false,
  seed_season_id uuid references public.seasons (id),
  cheer_count int not null default 0,
  comment_count int not null default 0,
  created_at timestamptz not null default now(),
  edited_at timestamptz
);
create index posts_private_created_idx on public.posts (is_private, created_at desc);
create index posts_user_created_idx on public.posts (user_id, created_at desc);
create index posts_plant_idx on public.posts (plant_id);
create index posts_season_created_idx on public.posts (seed_season_id, created_at desc);
create index posts_species_label_idx on public.posts (species_label);
create index posts_created_cheer_idx on public.posts (created_at, cheer_count desc);

create table public.cheers (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 200),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id, created_at);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('comment','cheer','delivery')),
  actor_id uuid references public.profiles (id) on delete cascade,
  post_id uuid references public.posts (id) on delete cascade,
  comment_id uuid references public.comments (id) on delete cascade,
  stage text check (stage in ('confirmed','preparing','shipped','received')),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

create table public.weekly_banner_taps (
  user_id uuid not null references public.profiles (id) on delete cascade,
  season_id uuid not null references public.seasons (id) on delete cascade,
  week smallint not null check (week between 1 and 8),
  created_at timestamptz not null default now(),
  primary key (user_id, season_id, week)
);

create table public.ad_banners (
  id uuid primary key default gen_random_uuid(),
  image_path text not null,
  small_text text not null check (char_length(small_text) <= 20),
  large_text text not null check (char_length(large_text) <= 40),
  link_url text not null,
  starts_on date not null,
  ends_on date not null,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table public.app_settings (
  id boolean primary key default true check (id),
  contact text,
  terms_url text,
  privacy_url text,
  intro_lines text[] not null default '{}' check (cardinality(intro_lines) <= 10),
  updated_at timestamptz not null default now()
);
insert into public.app_settings default values;

create table public.weather_daily (
  region_code text not null references public.regions (code),
  date date not null,
  tmin numeric(4,1),
  tmax numeric(4,1),
  fetched_at timestamptz not null default now(),
  primary key (region_code, date)
);

-- ───────────────────────── 함수 ─────────────────────────

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

-- 진행 중 시즌(upcoming·active) = 서울 오늘이 [recruit_start, start_date+55] 안. 겹침 금지라 최대 하나.
create function public.is_current_participant(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.applications a join public.seasons s on s.id = a.season_id
    where a.user_id = uid
      and (now() at time zone 'Asia/Seoul')::date between s.recruit_start and s.start_date + 55
  )
$$;

-- 첫 로그인 매칭(M-LG-02). 본인 또는 service role만.
create function public.match_application(uid uuid) returns setof public.applications
language plpgsql security definer set search_path = '' as $$
begin
  if uid is distinct from auth.uid() and coalesce(auth.role(), '') <> 'service_role' then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    update public.applications a set user_id = uid
    from public.seasons s, public.profiles p
    where a.season_id = s.id
      and p.id = uid and p.phone is not null and a.phone = p.phone
      and a.user_id is null
      and (now() at time zone 'Asia/Seoul')::date between s.recruit_start and s.start_date + 55
    returning a.*;
end $$;

-- CSV 업로드 뒤 이미 가입한 사용자와 매칭. 운영자만. 바뀐 행 수를 돌려준다.
create function public.match_applications_for_season(sid uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not public.is_admin() then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.applications a set user_id = p.id
  from public.profiles p
  where a.season_id = sid and a.user_id is null and a.phone = p.phone;
  get diagnostics n = row_count;
  return n;
end $$;

-- profile_cards 원천. 다른 사람에게는 id·nickname·avatar_path만 보인다.
-- shortcut: 함수라 전체 profiles를 훑는다(필터가 안으로 안 내려감). 사용자가 수만 명이 되면 다른 방식으로 바꾼다.
create function public.profile_cards_source() returns table (id uuid, nickname text, avatar_path text)
language sql stable security definer set search_path = '' as $$
  select id, nickname, avatar_path from public.profiles
$$;

create view public.profile_cards with (security_invoker = on) as
  select * from public.profile_cards_source();

-- ───────────────────────── 트리거 ─────────────────────────

-- 카카오(이메일이 아닌) 가입자에게 profiles 행을 만든다. 운영자(이메일 계정)는 profiles가 없다.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare nick text;
begin
  if coalesce(new.raw_app_meta_data ->> 'provider', 'email') = 'email' then
    return new;
  end if;
  nick := left(btrim(coalesce(
    new.raw_user_meta_data ->> 'nickname',
    new.raw_user_meta_data ->> 'name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'preferred_username', '')), 12);
  if char_length(nick) < 2 then nick := '씨앗친구'; end if;
  insert into public.profiles (id, nickname) values (new.id, nick) on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.on_cheer_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set cheer_count = cheer_count + 1 where id = new.post_id returning user_id into owner;
    if owner is distinct from new.user_id then
      insert into public.notifications (user_id, type, actor_id, post_id)
      values (owner, 'cheer', new.user_id, new.post_id);
    end if;
    return new;
  else
    update public.posts set cheer_count = greatest(cheer_count - 1, 0) where id = old.post_id;
    delete from public.notifications
      where type = 'cheer' and post_id = old.post_id and actor_id = old.user_id;
    return old;
  end if;
end $$;

create trigger cheers_change after insert or delete on public.cheers
  for each row execute function public.on_cheer_change();

create function public.on_comment_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare owner uuid;
begin
  if tg_op = 'INSERT' then
    update public.posts set comment_count = comment_count + 1 where id = new.post_id returning user_id into owner;
    if owner is distinct from new.user_id then
      insert into public.notifications (user_id, type, actor_id, post_id, comment_id)
      values (owner, 'comment', new.user_id, new.post_id, new.id);
    end if;
    return new;
  else
    -- 알림은 comment_id FK cascade로 지워진다
    update public.posts set comment_count = greatest(comment_count - 1, 0) where id = old.post_id;
    return old;
  end if;
end $$;

create trigger comments_change after insert or delete on public.comments
  for each row execute function public.on_comment_change();

-- 함수 실행 권한: RPC로 부를 것만 열어 둔다
revoke execute on function public.is_admin(), public.is_current_participant(uuid),
  public.match_application(uuid), public.match_applications_for_season(uuid),
  public.profile_cards_source(), public.handle_new_user(),
  public.on_cheer_change(), public.on_comment_change() from public, anon, authenticated;
grant execute on function public.is_admin(), public.is_current_participant(uuid),
  public.match_application(uuid), public.match_applications_for_season(uuid),
  public.profile_cards_source() to authenticated;

-- ───────────────────────── 열 권한 ─────────────────────────
-- 사용자가 API로 바꿀 수 있는 열만 연다(phone·카운트·작성자는 서버·트리거만).

revoke insert, update on public.profiles from anon, authenticated;
grant update (nickname, avatar_path, region_code, intro_seen_at) on public.profiles to authenticated;

revoke insert, update on public.posts from anon, authenticated;
grant insert (id, user_id, plant_id, plant_name, species_label, body, photo_paths, is_private, seed_season_id)
  on public.posts to authenticated;
grant update (plant_id, plant_name, species_label, body, photo_paths, is_private, seed_season_id, edited_at)
  on public.posts to authenticated;

revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

revoke select on public.profile_cards from anon;

-- ───────────────────────── RLS ─────────────────────────

alter table public.regions enable row level security;
alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.plant_species enable row level security;
alter table public.seasons enable row level security;
alter table public.season_weeks enable row level security;
alter table public.applications enable row level security;
alter table public.plants enable row level security;
alter table public.watering_logs enable row level security;
alter table public.posts enable row level security;
alter table public.cheers enable row level security;
alter table public.comments enable row level security;
alter table public.notifications enable row level security;
alter table public.weekly_banner_taps enable row level security;
alter table public.ad_banners enable row level security;
alter table public.app_settings enable row level security;
alter table public.weather_daily enable row level security;

-- regions: 전체 읽기, 쓰기 없음(시드)
create policy regions_read on public.regions for select to anon, authenticated using (true);

-- profiles
create policy profiles_read on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- admins: 본인 행만
create policy admins_read_self on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- 로그인 사용자 읽기 + 운영자 쓰기
create policy plant_species_read on public.plant_species for select to authenticated using (true);
create policy plant_species_admin on public.plant_species for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy seasons_read on public.seasons for select to authenticated using (true);
create policy seasons_admin on public.seasons for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy season_weeks_read on public.season_weeks for select to authenticated using (true);
create policy season_weeks_admin on public.season_weeks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy ad_banners_read on public.ad_banners for select to authenticated using (true);
create policy ad_banners_admin on public.ad_banners for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- app_settings: 비로그인도 읽기(인트로·약관 링크)
create policy app_settings_read on public.app_settings for select to anon, authenticated using (true);
create policy app_settings_admin on public.app_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- applications: 본인 매칭 행 읽기, 운영자 전체. 받았어요는 service role.
create policy applications_read on public.applications for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
create policy applications_admin on public.applications for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- plants: 본인
create policy plants_own on public.plants for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- watering_logs: 본인 식물의 것 읽기·추가·삭제
create policy watering_logs_read on public.watering_logs for select to authenticated
  using (exists (select 1 from public.plants p where p.id = plant_id and p.user_id = (select auth.uid())));
create policy watering_logs_insert on public.watering_logs for insert to authenticated
  with check (exists (select 1 from public.plants p where p.id = plant_id and p.user_id = (select auth.uid())));
create policy watering_logs_delete on public.watering_logs for delete to authenticated
  using (exists (select 1 from public.plants p where p.id = plant_id and p.user_id = (select auth.uid())));

-- posts: 공개 글 + 내 글, 운영자 전체. 나만 보기는 작성자만.
create policy posts_read on public.posts for select to authenticated
  using (not is_private or user_id = (select auth.uid()) or (select public.is_admin()));
create policy posts_insert on public.posts for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy posts_update on public.posts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy posts_delete on public.posts for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- cheers: 글을 읽을 수 있으면 읽기(하위 쿼리에 posts RLS가 걸린다), 본인 추가·삭제
create policy cheers_read on public.cheers for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy cheers_insert on public.cheers for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy cheers_delete on public.cheers for delete to authenticated
  using (user_id = (select auth.uid()));

-- comments: 글을 읽을 수 있으면 읽기, 본인 추가, 본인·운영자 삭제, 수정 없음
create policy comments_read on public.comments for select to authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy comments_insert on public.comments for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.posts p where p.id = post_id));
create policy comments_delete on public.comments for delete to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));

-- notifications: 본인 읽기·읽음 처리. 추가는 트리거·service role.
create policy notifications_read on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- weekly_banner_taps: 본인 읽기·추가
create policy taps_read on public.weekly_banner_taps for select to authenticated
  using (user_id = (select auth.uid()));
create policy taps_insert on public.weekly_banner_taps for insert to authenticated
  with check (user_id = (select auth.uid()));

-- weather_daily: 로그인 사용자 읽기, 쓰기는 service role
create policy weather_daily_read on public.weather_daily for select to authenticated using (true);

-- ───────────────────────── Storage ─────────────────────────
-- images 버킷(public read). users/{uid}/... 본인, admin/... 운영자만 쓴다.
-- select 정책을 두지 않는다: 공개 URL은 정책 없이 열리고, 목록 조회는 막는다.

insert into storage.buckets (id, name, public) values ('images', 'images', true)
  on conflict (id) do nothing;

create policy images_user_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy images_user_delete on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = 'users'
    and (storage.foldername(name))[2] = (select auth.uid())::text);
create policy images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'images' and (storage.foldername(name))[1] = 'admin' and (select public.is_admin()));
create policy images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'images' and (storage.foldername(name))[1] = 'admin' and (select public.is_admin()));
