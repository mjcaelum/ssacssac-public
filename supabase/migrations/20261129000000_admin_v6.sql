-- V6-13 운영자 피드 관리 신고 탭·숨기기(02-contracts A-FD-01). 소모임·환경활동 운영자 동작은 기존 RLS(운영자 정책)로 충분하다.

-- 숨기기 / 숨김 풀기. posts는 작성자만 update 정책이 있고 hidden_at 열 권한도 없어 운영자 전용 RPC로 바꾼다.
-- 숨기면 그 기록의 신고를 처리됨(resolved_at)으로 둔다. 작성자에게 알리지 않는다. 없는 글이면 false
create function public.admin_set_post_hidden(pid uuid, hidden boolean) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  update public.posts set hidden_at = case when hidden then coalesce(hidden_at, now()) end where id = pid;
  if not found then return false; end if;
  if hidden then
    update public.reports set resolved_at = now() where target_type = 'post' and target_id = pid and resolved_at is null;
  end if;
  return true;
end $$;

-- 신고 탭: 신고가 1건 이상인 기록, 신고 수 desc → 최신순, keyset (report_count, created_at, id).
-- p_q = 내용 또는 작성자 닉네임. security invoker: reports·posts·profiles 운영자 RLS가 그대로 걸린다
create function public.reported_posts_admin(
  p_q text default null,
  p_after_count int default null,
  p_after_at timestamptz default null,
  p_after_id uuid default null,
  p_limit int default 51
) returns table (id uuid, report_count int, created_at timestamptz)
language sql stable security invoker set search_path = '' as $$
  with c as (
    select r.target_id, count(*)::int as n from public.reports r where r.target_type = 'post' group by r.target_id
  )
  select p.id, c.n, p.created_at
  from c join public.posts p on p.id = c.target_id
  where public.is_admin()
    and (p_q is null or position(lower(p_q) in lower(p.body)) > 0
         or exists (select 1 from public.profiles pr where pr.id = p.user_id and position(lower(p_q) in lower(pr.nickname)) > 0))
    and (p_after_id is null or (c.n, p.created_at, p.id) < (p_after_count, p_after_at, p_after_id))
  order by c.n desc, p.created_at desc, p.id desc
  limit least(greatest(coalesce(p_limit, 51), 1), 101)
$$;

revoke execute on function public.admin_set_post_hidden(uuid, boolean), public.reported_posts_admin(text, int, timestamptz, uuid, int)
  from public, anon, authenticated;
grant execute on function public.admin_set_post_hidden(uuid, boolean), public.reported_posts_admin(text, int, timestamptz, uuid, int)
  to authenticated;
