-- A-EV-02 CSV 업로드는 service role로 확인 행을 넣는다(전화번호 매칭). 그때는 사용자용 검사(진행 중만, 확인 값 비우기)를 건너뛴다.
create or replace function public.eco_participations_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() and coalesce(auth.role(), '') <> 'service_role' then
    if not public.activity_is_open(new.activity_id) then raise exception 'ACTIVITY_CLOSED'; end if;
    new.applied_at := now();
    new.confirmed_at := null;
    new.confirm_method := null;
    if new.group_id is not null and not exists (
      select 1 from public.group_members where group_id = new.group_id and user_id = new.user_id) then
      new.group_id := null;
    end if;
  end if;
  return new;
end $$;
