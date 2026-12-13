// M-LG-01 첫 화면 · 카카오 로그인 (Figma 2066:10361).
// "씨앗의 숲 신청하기 ›"는 운영자가 서비스 설정에 신청 링크를 넣었을 때만 보인다.
// 그 아래 "씨앗의 숲이 뭔가요? ›"는 늘 보이고 안내 팝업을 연다(AboutCampaign, mj 요청 2026-12-11).
import { IconChevronRight, LogoWordmark } from "@/components/icons";
import { pageShell } from "@/components/user/pageShell";
import { SeedDoctor } from "@/components/user/SeedDoctor";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import { safeNext } from "@/lib/domain/login";
import { getApplyUrl, getCampaignIntro } from "@/lib/server/queries/common";
import { AboutCampaign } from "./AboutCampaign";
import { KakaoLoginButton } from "./KakaoLoginButton";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const [{ error, next }, applyUrl, intro] = await Promise.all([searchParams, getApplyUrl(), getCampaignIntro()]);
  return (
    <main className={pageShell.default}>
      <div className="flex flex-col items-center gap-4 px-gutter pt-24">
        <div className="flex size-[200px] items-center justify-center rounded-full bg-bg-brand-weak">
          {/* 새싹 그림 대신 씨앗 박사(mj 요청 2026-12-11, 시안은 새싹) */}
          <SeedDoctor situation="login" height={150} alt="" loading="eager" />
        </div>
        <h1>
          {/* 홈 상단 바와 같은 "싹싹" 글자 로고(73×31)를 1.5배로(mj 요청 2026-12-11, 시안은 새싹 마크 + 글자) */}
          <LogoWordmark className="h-[46.5px] w-[109.5px] text-text-primary" />
        </h1>
        <p className="text-center text-body-2-regular text-text-secondary">
          씨앗을 받고 {SEASON_WEEKS}주 동안 함께 키워요.
          <br />
          서울환경연합 씨앗의 숲 캠페인
        </p>
      </div>
      <div className="flex-1" />
      <div className="px-gutter pb-[max(var(--onboard-bottom),env(safe-area-inset-bottom))]">
        <KakaoLoginButton next={safeNext(typeof next === "string" ? next : null)} initialError={error !== undefined} />
        {applyUrl && (
          <p className="mt-4 flex items-center justify-center gap-1 text-caption-1-regular text-text-tertiary">
            아직 신청하지 않았나요?
            <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-caption-1-medium text-text-brand">
              씨앗의 숲 신청하기
              <IconChevronRight className="size-3" />
            </a>
          </p>
        )}
        <AboutCampaign intro={intro} />
      </div>
    </main>
  );
}
