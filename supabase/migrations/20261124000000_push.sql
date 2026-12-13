-- 앱 푸시: 기기 토큰 테이블과 알림 설정 컬럼
create table public.push_tokens (
  token text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  platform text not null check (platform in ('android', 'ios')),
  updated_at timestamptz not null default now()
);
create index push_tokens_user_id_idx on public.push_tokens (user_id);
-- 읽기·쓰기는 서버(service role)만 한다. 정책을 두지 않아 사용자 세션으로는 접근할 수 없다.
alter table public.push_tokens enable row level security;

alter table public.profiles
  add column push_water boolean not null default true,
  add column push_delivery boolean not null default true,
  add column water_push_sent_on date;

-- profiles는 열 단위 update 권한이라 새 설정 열만 추가로 연다(water_push_sent_on은 서버만 쓴다).
grant update (push_water, push_delivery) on public.profiles to authenticated;
