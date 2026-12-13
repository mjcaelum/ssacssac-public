-- LETTER-GREET (mj 요청 2026-12-09): 싹싹레터 씨앗 박사 인사 문구를 운영자가 시즌별로 고친다.
-- 열을 더하기만 한다(기존 열·행은 그대로). null = 기본 문구(lib/domain/letter.ts LETTER_GREETING_DEFAULTS).
-- 1~8주 인사는 주차 행(season_weeks.greeting), 0주(키우는 환경)·빈 주차 안내는 시즌 행(seasons.letter_greeting_env·letter_greeting_empty).
-- 권한: 두 테이블 모두 기존 정책 그대로(읽기 = 로그인 사용자 전체, 쓰기 = is_admin()). 열 단위 grant 없음.
-- 길이 80은 lib/domain/constants.ts LETTER_GREETING_MAX와 같게. 줄바꿈 없음, 앞뒤 공백 없음, 빈 문자열 대신 null.

alter table public.season_weeks
  add column greeting text
    constraint season_weeks_greeting_check
    check (char_length(greeting) between 1 and 80 and greeting !~ '[\r\n]' and greeting !~ '^\s' and greeting !~ '\s$');

alter table public.seasons
  add column letter_greeting_env text
    constraint seasons_letter_greeting_env_check
    check (char_length(letter_greeting_env) between 1 and 80 and letter_greeting_env !~ '[\r\n]' and letter_greeting_env !~ '^\s' and letter_greeting_env !~ '\s$'),
  add column letter_greeting_empty text
    constraint seasons_letter_greeting_empty_check
    check (char_length(letter_greeting_empty) between 1 and 80 and letter_greeting_empty !~ '[\r\n]' and letter_greeting_empty !~ '^\s' and letter_greeting_empty !~ '\s$');
