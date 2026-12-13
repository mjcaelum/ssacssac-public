# 싹싹

서울환경연합 '씨앗의 숲' 캠페인 참가자를 위한 식물 키우기 웹서비스입니다. 씨앗을 신청해 받은 사람이 물 주는 날을 챙기고, 자라는 모습을 기록해 이웃과 나누도록 돕습니다. 카카오테크포임팩트 프로젝트로 만들었습니다.

## 무엇을 할 수 있나요

**참가자 (모바일 웹 · 앱)**

- **홈**: 씨앗 배송 현황, 내 식물, 이번 주 싹싹레터, 다른 참가자의 인기 기록을 한눈에 봅니다.
- **관리**: 식물을 등록하고 "물 줬어요"를 눌러 물 주기를 기록합니다. 다음 물 줄 날을 계산해 주고, 그날 아침 푸시로 알려 줍니다.
- **피드**: 사진과 글로 식물 기록을 남기고, 다른 사람 기록에 응원과 댓글을 답니다. 주차·식물 종류로 걸러 보거나 검색할 수 있습니다.
- **소모임**: 같은 식물을 키우는 사람끼리 모임을 만들고 환경활동에 함께 참여합니다.
- **MY**: 내 기록, 북마크한 이웃, 알림과 설정을 봅니다.
- **싹싹레터**: 시즌 주차마다 씨앗 박사가 그 주에 할 일을 알려 줍니다.
- **첫 미션**: 처음 온 사람이 식물 등록, 물 주기, 첫 기록, 응원을 한 번씩 해 보도록 안내합니다.

**운영자 (PC)**

- 시즌 설정, 신청 명단 CSV 올리기, 배송 상태 일괄 변경
- 주차별 돌봄 안내와 싹싹레터, 식물 정보, 홈 배너 관리
- 피드·신고 관리, 소모임과 환경활동 관리

## 기술

- Next.js (App Router) · React · TypeScript · Tailwind CSS
- Supabase (Postgres, RLS, Auth, Storage) · 카카오 로그인
- Vercel 배포와 Cron (날씨 수집, 물 주기 푸시)
- Capacitor (Android · iOS 앱 껍데기) · Firebase Cloud Messaging
- 기상청 단기예보 (지역별 기온 안내)

## 실행하기

Node.js와 Supabase 프로젝트가 필요합니다.

```bash
npm ci
cp .env.example .env.local   # 값 채우기
npm run dev
```

- 환경 변수 이름과 설명은 `.env.example`에 있습니다.
- DB는 `supabase/migrations/`의 SQL을 파일 이름 순서대로 적용하고, `supabase/seed/`의 CSV(식물 종, 지역)를 넣습니다.
- 로컬에서 `DEV_LOGIN=1`을 주면 카카오 없이 `/auth/dev?as=a`로 로그인할 수 있습니다.

```bash
npm run typecheck   # 타입 검사
npm test            # 단위 테스트
npm run build       # 빌드
```

## 폴더

| 경로 | 내용 |
| --- | --- |
| `app/` | 화면과 라우트 (사용자 `(user)`, 운영자 `admin`, Cron `api/cron`) |
| `components/` | 화면 컴포넌트 (`ui` 공통, `user`, `admin`) |
| `lib/domain/` | 물 주기·주차 계산 같은 도메인 규칙과 테스트 |
| `lib/server/` | Server Action과 조회 |
| `supabase/` | 마이그레이션과 초기 데이터 |
| `android/`, `ios/` | Capacitor 앱 프로젝트 |
