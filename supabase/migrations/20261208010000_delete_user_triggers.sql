-- QA FM X1: 물 준 기록이 있는 사용자는 탈퇴(auth.admin.deleteUser)가 실패했다.
-- auth 서버(supabase_auth_admin)가 auth.users를 지우면 cascade로 watering_logs delete 트리거가 돌고,
-- on_watering_change()가 security invoker라 plants update 권한이 없어 'permission denied for table plants'.
-- security definer로 바꾼다. 하는 일은 그대로(그 기록의 식물 snoozed_to만 비움)이고, 기록을 넣고 지우는 권한은
-- 여전히 watering_logs RLS가 막으므로 권한이 넓어지지 않는다.
-- 2026-12-08 원격 카탈로그 확인: public 스키마 트리거 함수 중 definer가 아닌 것은 이 함수 하나뿐이다.
create or replace function public.on_watering_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.plants set snoozed_to = null
    where id = coalesce(new.plant_id, old.plant_id) and snoozed_to is not null;
  return null;
end $$;
