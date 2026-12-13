-- M3 피드: 게시물 쓰기 검사·씨앗의 숲 태그 계산, 피드 조회 함수, 새 소식 조회 함수.

-- 게시물 추가·수정 검사. Server Action도 같은 검사를 하지만, API로 바로 쓰는 경우를 DB가 막는다.
-- 1) 사진 경로는 작성자의 users/{uid}/posts/{파일} 만
-- 2) plant_id는 작성자의 식물만
-- 3) seed_season_id는 클라이언트 값을 믿지 않고 여기서 정한다(01-erd posts):
--    식물의 seed_season_id = S이고 올린 날(서울, created_at)이 S의 1~8주차면 S, 아니면 null.
--    식물이 그대로면 기존 값 유지(식물 삭제로 plant_id가 null이 되어도 태그 유지),
--    식물을 직접 입력으로 바꾸면(plant_id → null) null로 지우는 것만 받는다.
create function public.posts_guard() returns trigger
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
  elsif new.plant_id is not distinct from old.plant_id or new.seed_season_id is not null then
    new.seed_season_id := old.seed_season_id;
  end if;
  return new;
end $$;

create trigger posts_guard before insert or update on public.posts
  for each row execute function public.posts_guard();

-- 공개 글 목록(피드 탭 M-FD-01, 홈 인기 게시물, 다른 사람 피드 M-FD-05).
-- security invoker: posts RLS가 그대로 걸리고, 나만 보기는 내 글이라도 빼 둔다.
-- 정렬: latest = (created_at, id) desc, popular = (cheer_count, created_at, id) desc. 커서는 마지막 행의 그 값들(keyset).
-- p_week는 p_season과 함께: 그 시즌 시작일 기준 올린 날(서울) 주차.
create function public.feed_posts(
  p_sort text default 'latest',
  p_since timestamptz default null,
  p_season uuid default null,
  p_week int default null,
  p_species text default null,
  p_user uuid default null,
  p_after_cheer int default null,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_limit int default 21
) returns setof public.posts
language sql stable security invoker set search_path = '' as $$
  select p.* from public.posts p
  where not p.is_private
    and (p_since is null or p.created_at >= p_since)
    and (p_season is null or p.seed_season_id = p_season)
    and (p_week is null or ((p.created_at at time zone 'Asia/Seoul')::date
          - (select s.start_date from public.seasons s where s.id = p_season)) between 7 * (p_week - 1) and 7 * p_week - 1)
    and (p_species is null or p.species_label = p_species)
    and (p_user is null or p.user_id = p_user)
    and (p_after_id is null or case when p_sort = 'popular'
          then (p.cheer_count, p.created_at, p.id) < (p_after_cheer, p_after_at, p_after_id)
          else (p.created_at, p.id) < (p_after_at, p_after_id) end)
  order by case when p_sort = 'popular' then p.cheer_count end desc nulls last, p.created_at desc, p.id desc
  limit least(greatest(p_limit, 1), 51)
$$;

-- 피드 식물 종류 시트: 공개 글의 species_label(중복 없이, 가나다순).
create function public.feed_species_labels(p_q text default null) returns setof text
language sql stable security invoker set search_path = '' as $$
  select distinct p.species_label from public.posts p
  where not p.is_private and p.species_label is not null
    and (p_q is null or position(lower(p_q) in lower(p.species_label)) > 0)
  order by 1
  limit 200
$$;

-- 홈 새 소식 원천(05 Q1 mj 결정): 다른 사람의 공개 글, 다른 사람의 식물 등록. 각각 최신 p_limit개.
-- 다른 사람 식물은 RLS로 못 읽으므로 security definer로 필요한 값만 돌려준다:
-- 식물은 작성자 id·등록 시각·종류 이름만(별명·사진·둔 곳은 보내지 않는다). 주차 소식은 서버(TS)가 시즌으로 만든다.
create function public.home_news(p_limit int default 5)
returns table (kind text, at timestamptz, actor_id uuid, post_id uuid, label text)
language sql stable security definer set search_path = '' as $$
  (select 'post', p.created_at, p.user_id, p.id, p.plant_name
     from public.posts p
    where not p.is_private and p.user_id <> auth.uid()
    order by p.created_at desc limit least(p_limit, 20))
  union all
  (select 'plant', pl.created_at, pl.user_id, null::uuid, coalesce(sp.name, pl.custom_species)
     from public.plants pl left join public.plant_species sp on sp.id = pl.species_id
    where pl.user_id <> auth.uid()
    order by pl.created_at desc limit least(p_limit, 20))
$$;

create index plants_created_idx on public.plants (created_at desc);
-- 운영자 피드 관리 댓글 탭(전체 댓글 최신순)
create index comments_created_idx on public.comments (created_at desc);

revoke execute on function public.posts_guard(), public.feed_posts(text, timestamptz, uuid, int, text, uuid, int, timestamptz, uuid, int),
  public.feed_species_labels(text), public.home_news(int) from public, anon, authenticated;
grant execute on function public.feed_posts(text, timestamptz, uuid, int, text, uuid, int, timestamptz, uuid, int),
  public.feed_species_labels(text), public.home_news(int) to authenticated;
