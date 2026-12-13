-- QA TL F2: "연결 풀기"를 화면이 본 연결 계정과 지금 연결된 계정이 같을 때만 한다.
-- 같은 행에 요청이 두 번 가면 두 번째 요청이 그 사이 재매칭으로 연결된 다른 계정까지 풀고 입력값을 지웠다.
-- 반환: true = 풀었음(또는 둘 다 연결 없음), false = 연결 상태가 바뀌어 아무것도 안 함.

drop function public.unlink_application(uuid);

create function public.unlink_application(app_id uuid, expected_user uuid) returns boolean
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
  if linked is distinct from expected_user then return false; end if;
  if linked is null then return true; end if;

  update public.profiles set phone = null, applicant_name = null, applicant_agreed_at = null where id = linked;
  update public.applications set user_id = null where id = app_id;
  perform public.match_applications_for_season(sid);
  return true;
end $$;

revoke execute on function public.unlink_application(uuid, uuid) from public, anon, authenticated;
grant execute on function public.unlink_application(uuid, uuid) to authenticated;
