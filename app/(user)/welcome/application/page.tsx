// M-LG-02 신청 내역 확인 (Figma 2066:10334). 첫 로그인에서 신청 명단과 새로 매칭됐을 때만 콜백이 보낸다.
// ?from=settings: 설정에서 연결했으면 홈이 아니라 설정으로 돌아간다(최종 QA M1 질문 2, mj 2026-11-27). "다음" = finishOnboarding 뒤 홈(FM).
import Image from "next/image";
import { redirect } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { ContactButton } from "@/components/user/ContactButton";
import { campaignName } from "@/components/user/postText";
import { pageShell } from "@/components/user/pageShell";
import { toSeoulDate } from "@/lib/domain/dates";
import { getContact } from "@/lib/server/queries/common";
import { finishOnboarding } from "@/lib/server/actions/welcome";
import { getMyApplication } from "@/lib/server/queries/welcome";
import { FinishOnboardingButton } from "../FinishOnboardingButton";

export default async function ApplicationPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [app, contact, { from }] = await Promise.all([getMyApplication(), getContact(), searchParams]);
  const fromSettings = from === "settings";
  if (!app) {
    // 신청이 없으면 첫 로그인 흐름만 끝내고 홈으로(설정 모드는 기록 없이 설정으로)
    if (fromSettings) redirect("/settings");
    await finishOnboarding();
    redirect("/home");
  }

  const rows = [
    ["씨앗", app.speciesName],
    ["신청일", toSeoulDate(app.appliedAt).replaceAll("-", ".")],
    ["받는 방법", "우편(일반)"],
  ];

  return (
    <main className={pageShell.default}>
      <div className="flex flex-col items-center gap-3 px-gutter pt-(--onboard-top) text-center">
        <Image src="/assets/icon3d/check.png" alt="" width={96} height={96} priority />
        <h1 className="text-title-1 text-text-primary">신청 내역을 찾았어요</h1>
        <p className="text-body-2-regular text-text-secondary">
          {app.name}님, {campaignName(app.seasonNumber)}에 함께해요!
        </p>
      </div>
      <section className="mx-gutter mt-7 flex flex-col gap-3 rounded-card bg-bg-elevated p-5">
        <h2 className="text-body-1-bold text-text-primary">신청 정보</h2>
        <dl className="flex flex-col gap-3">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-start gap-2">
              <dt className="flex-1 text-body-2-regular text-text-tertiary">{label}</dt>
              <dd className="text-right text-body-2-medium text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="flex-1" />
      <div className="flex flex-col items-center gap-3 px-gutter pt-6 pb-[max(var(--onboard-bottom),env(safe-area-inset-bottom))]">
        <FinishOnboardingButton fromSettings={fromSettings} className={`flex w-full ${buttonClass("primary", "l")}`}>
          {fromSettings ? "설정으로 돌아가기" : "다음"}
        </FinishOnboardingButton>
        <ContactButton contact={contact} className="px-2 py-1 text-caption-1-medium text-text-tertiary">
          내 신청이 아닌가요?
        </ContactButton>
      </div>
    </main>
  );
}
