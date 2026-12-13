-- M4 콘텐츠(A-CT-01·04): 시안에 맞춘 제한·광고 배너 노출 토글·배너 순서 한 번에 바꾸기.

-- 시안 A-CT-01 글자 수 표시 "22 / 30자"(배너 문구), "21 / 40자"(글쓰기 안내). 01-erd 60자(Claude 결정)를 시안 값으로 줄인다.
alter table public.season_weeks drop constraint season_weeks_care_text_check,
  add constraint season_weeks_care_text_check check (char_length(care_text) <= 30);
alter table public.season_weeks drop constraint season_weeks_write_hint_check,
  add constraint season_weeks_write_hint_check check (char_length(write_hint) <= 40);

-- 시안 A-CT-04 "노출: 기간 안에 홈에 보여 주기" 토글. 이미지는 운영자 업로드 경로만, 링크는 http(s)만.
alter table public.ad_banners
  add column enabled boolean not null default true,
  add constraint ad_banners_image_path_check check (image_path like 'admin/banners/%' and image_path not like '%..%'),
  add constraint ad_banners_link_url_check check (link_url ~* '^https?://');

-- 배너 순서: ids 순서대로 sort_order = 0..n-1. ids는 지금 배너 전부와 정확히 같아야 한다(빠짐·중복·없는 id면 INVALID_INPUT).
-- security invoker: ad_banners RLS(운영자만 쓰기)가 그대로 걸린다. 한 문장으로 바꿔 중간 상태가 보이지 않는다.
create function public.reorder_banners(ids uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = 'P0001';
  end if;
  if cardinality(ids) <> (select count(distinct x) from unnest(ids) x)
     or (select count(*) from public.ad_banners) <> cardinality(ids)
     or exists (select 1 from unnest(ids) x where not exists (select 1 from public.ad_banners b where b.id = x)) then
    raise exception 'INVALID_INPUT' using errcode = 'P0001';
  end if;
  update public.ad_banners b set sort_order = o.ord - 1
    from unnest(ids) with ordinality as o(id, ord)
   where b.id = o.id;
end $$;

revoke execute on function public.reorder_banners(uuid[]) from public, anon, authenticated;
grant execute on function public.reorder_banners(uuid[]) to authenticated;
