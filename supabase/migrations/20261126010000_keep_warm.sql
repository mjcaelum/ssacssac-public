-- Vercel 함수가 식지 않게 5분마다 /login을 부른다. 한동안 요청이 없으면 첫 화면이 1~4초 걸렸다(2026-11-26 측정).
-- GitHub Actions 대신 여기서 도는 이유: 비공개 저장소라 5분 간격이면 무료 분량(월 2,000분)을 넘긴다.
-- shortcut: 주소를 그대로 적었다, 도메인을 바꾸면 이 작업을 새 주소로 다시 등록한다.

create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

-- pg_net은 응답을 기다리지 않는다. 응답은 net._http_response에 6시간 남았다가 지워진다.
select cron.schedule('keep-warm', '*/5 * * * *',
  $$select net.http_get('https://seed-forest-eight.vercel.app/login', timeout_milliseconds := 10000)$$);

-- 실행 기록이 하루 288줄씩 쌓이므로 7일 지난 것은 매일 새벽 3시(KST)에 지운다.
select cron.schedule('keep-warm-cleanup', '0 18 * * *',
  $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);
