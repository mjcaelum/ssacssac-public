// 02-contracts 0장 상수. (Claude 결정) 값도 여기 한 곳에서 바꾼다.
// "DB …도 같이 바꿔야 함"이 붙은 값은 DB check·트리거·SQL 함수에도 같은 숫자가 있어 새 마이그레이션이 필요하다.
export const MAX_PLANTS = 10 // DB plants_guard(20261123010000_seed_lock)의 10도 같이 바꿔야 함(마이그레이션 필요)
// DB plants.nickname check(1~12)·_unique_plant_name(left 12)도 같이 바꿔야 함(마이그레이션 필요). posts.plant_name(20자)보다 크면 그 별명으로 쓴 글 저장이 막힌다
export const PLANT_NICKNAME_MAX = 12
// DB profiles.nickname check(2~12)·handle_new_user(left 12, 2자 미만이면 기본 닉네임)도 같이 바꿔야 함(마이그레이션 필요)
export const PROFILE_NICKNAME_MIN = 2
export const PROFILE_NICKNAME_MAX = 12
// DB posts.photo_paths(1~4)·posts.body(500)·comments.body(1~200) check도 같이 바꿔야 함(마이그레이션 필요)
export const POST_PHOTOS_MAX = 4
export const POST_BODY_MAX = 500
export const COMMENT_MAX = 200
// DB seasons_no_overlap(+56)·season_weeks/weekly_banner_taps week(1~8)·is_current_participant·match_application·mark_received·posts_guard(+55)도 같이 바꿔야 함(마이그레이션 필요)
export const SEASON_WEEKS = 8
export const SEASON_LAST_DAY = SEASON_WEEKS * 7 - 1 // 8주차 마지막 날 = 시작일 + 55
export const POPULAR_DAYS = 7
export const POPULAR_LIMIT = 10
export const HOME_PLANTS = 3
// SQL 목록 함수(feed_posts·bookmarked_neighbors·my_groups·my_activities 등, p_limit 기본 21)의 상한 51(= 한 쪽 + 1)보다 크게 올리면 목록이 조용히 잘린다. 올리려면 그 함수들도(마이그레이션 필요)
export const FEED_PAGE = 20
export const PLANT_POSTS_PAGE = 30 // M-MG-04 이 식물의 기록 전체 (Claude 결정)
export const PLANT_DETAIL_POSTS = 9 // M-MG-02 식물 상세 기록 칸 (Claude 결정)
export const DELIVERY_LATE_DAYS = 7
export const GUIDE_TODOS_MAX = 3 // DB season_weeks.guide_todos check(3줄 이하)도 같이 바꿔야 함(마이그레이션 필요). 한 줄 길이(GUIDE_TODO_MAX)는 서버만
// SQL 함수 reported_posts_admin 상한 101(= 한 쪽 + 1)보다 크게 올리면 목록이 조용히 잘린다(마이그레이션 필요)
export const ADMIN_PAGE = 50 // 운영자 신청 명단 한 쪽 행 수 (Claude 결정)
export const SPECIES_SEARCH_LIMIT = 100 // 종류 검색 시트 결과 수(02-contracts searchSpecies)
// 식물 종류 이름·직접 입력 종류·게시물 식물 이름(1~20자). DB plant_species.name·plants.custom_species·posts.plant_name·posts.species_label check도 같이 바꿔야 함(마이그레이션 필요)
export const SPECIES_NAME_MAX = 20
export const SPECIES_QUERY_MAX = SPECIES_NAME_MAX // 종류 검색어·피드 종류 필터(= 종류 이름)는 앞뒤 공백을 지우고 이 길이에서 자른다
// 운영자 식물 정보 입력칸(A-CT-03) 글자 수. 화면 maxLength만 있고 서버 스키마·DB에는 한도가 없다
export const SPECIES_SUNLIGHT_MAX = 120
export const SPECIES_SOIL_MAX = 100
// 물 주기 간격(식물·종류 공용: 사용자 시트·운영자 입력·서버). DB plant_species·plants water_interval_days check(1~60)도 같이 바꿔야 함(마이그레이션 필요)
export const WATER_INTERVAL_MIN = 1
export const WATER_INTERVAL_MAX = 60
// M-LG-04 신청 이름(trim 뒤 1~30자). DB applications.name·profiles.applicant_name check도 같이 바꿔야 함(마이그레이션 필요)
export const APPLICANT_NAME_MAX = 30
// M-LG-04 전화번호 숫자 수(다 차면 이름 칸으로). 저장 가능한 번호는 0으로 시작하는 9~11자리(phone.ts isValidPhone). DB profiles·applications phone check(9~11자리)도 같이 바꿔야 함(마이그레이션 필요)
export const APPLICANT_PHONE_DIGITS = 11
// 사진 한 장 한도. Storage images 버킷 file_size_limit(5242880)·allowed_mime_types(jpeg·png·webp, 마이그레이션 m2_plants)도 같이 바꿔야 함 (Claude 결정)
export const UPLOAD_MAX_MB = 5
export const UPLOAD_MAX_BYTES = UPLOAD_MAX_MB * 1024 * 1024
export const UPLOAD_MAX_SIDE = 1600 // 올리기 전 긴 변을 이 크기로 줄인다(JPEG)
export const UPLOAD_JPEG_QUALITY = 0.85
// 운영자 홈 광고 배너 이미지(A-CT-04): 정사각형, 한 변 300px 이상. 비율 허용 오차는 components/admin/banner-check.ts
export const BANNER_IMAGE_MIN_SIDE = 300
// 운영자 환경활동 이미지(A-EV-01): 가로 2:1, 가로 600px 이상, 비율 오차 |가로÷세로 - 2| ≤ 0.1
export const ACTIVITY_IMAGE_MIN_WIDTH = 600
export const ACTIVITY_IMAGE_RATIO = 2 // 가로 ÷ 세로
export const ACTIVITY_IMAGE_RATIO_GAP = 0.1
export const REGION_QUERY_MAX = 20 // 설정 우리 동네 검색어(입력칸·서버 자르기)
export const NICKNAME_MATCH_LIMIT = 200 // 검색·운영자 목록에서 닉네임으로 찾을 때 먼저 모으는 사용자 수(shortcut, lib/server/actions/feed.ts)
export const BODY_PREVIEW = 60 // PostThumb.bodyPreview 앞 60자
// 새 기록 글 입력칸 기본 안내(시안 M-MY-02). 돌봄에서 열면 그 주차 write_hint
export const COMPOSE_PLACEHOLDER = '오늘 식물은 어떤가요? 자랑도 고민도 좋아요.'
// ── M4 ── 운영자 입력 한도(05 Q14). 돌봄 문구·글쓰기 안내·할 일 한 줄은 시안 A-CT-01·02 글자 수 표시 값
// DB season_weeks care_text(30)·write_hint(40)·guide_title(30)·guide_body(500), ad_banners small_text(20)·large_text(40) check도 같이 바꿔야 함(마이그레이션 필요)
export const CARE_TEXT_MAX = 30
export const WRITE_HINT_MAX = 40
export const GUIDE_TITLE_MAX = 30
export const GUIDE_BODY_MAX = 500
export const GUIDE_TODO_MAX = 30
// 싹싹레터 씨앗 박사 인사(0주·1~8주·빈 주차, LETTER-GREET). 한 줄. DB season_weeks.greeting·seasons.letter_greeting_env·letter_greeting_empty check(1~80)도 같이 바꿔야 함(마이그레이션 필요)
export const LETTER_GREETING_MAX = 80
export const BANNER_SMALL_MAX = 20
export const BANNER_LARGE_MAX = 40
export const SEARCH_QUERY_MAX = 40 // 검색어(사용자 검색·운영자 피드/소모임 검색)는 앞뒤 공백을 지우고 이 길이에서 자른다 (Claude 결정)
// ── v1.6 소모임·환경활동 (02-contracts 0장). DB check·트리거에도 같은 값이 있다(마이그레이션 20261128000000_groups) ──
// 아래 값을 바꾸면 DB도 같이 바꿔야 함(마이그레이션 필요): groups name(2~20)·intro(1~100)·capacity(5~50, 기본 20), group_boards name(2~10)·group_boards_guard(4),
// group_posts body(500)·photo_paths(4), group_comments body(200), create_group·transfer_leader(2), activity_going_count([1:3]), closed_groups_due·purge_closed_group(7 days, 둘 다 함께)
export const GROUPS_LED_MAX = 2 // 한 사람이 모임장인 운영 중 모임 (mj 결정 2026-11-28)
export const GROUP_NAME_MIN = 2
export const GROUP_NAME_MAX = 20
export const GROUP_INTRO_MAX = 100
export const GROUP_CAPACITY_MIN = 5 // Claude 결정
export const GROUP_CAPACITY_MAX = 50
export const GROUP_CAPACITY_DEFAULT = 20
export const GROUP_BOARDS_CUSTOM_MAX = 4 // 자유게시판·가입인사 포함 (mj 결정 2026-11-28)
export const BOARD_NAME_MIN = 2 // Claude 결정
export const BOARD_NAME_MAX = 10 // Claude 결정
export const GROUP_POST_PHOTOS_MAX = 4
export const GROUP_POST_BODY_MAX = 500
export const HOME_GROUPS = 3 // 홈 내 소모임 (Claude 결정)
export const GROUP_CLOSED_KEEP_DAYS = 7 // 닫은 뒤 읽기 전용 기간 (mj 결정 2026-11-28)
export const GROUP_GOING_AVATARS = 3 // "우리 모임 N명 참여 예정" 프로필 겹침 수 (Claude 결정)
// 운영자 환경활동 입력(A-EV-01). DB eco_activities title(1~30)·intro(300)·time_label(20)·place(30) check도 같이 바꿔야 함(마이그레이션 필요)
export const ACTIVITY_TITLE_MAX = 30
export const ACTIVITY_INTRO_MAX = 300
export const ACTIVITY_TIME_MAX = 20
export const ACTIVITY_PLACE_MAX = 30
