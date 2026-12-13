// Figma A-CT-02 (2019:2351). 싹싹레터: 탭(주차별 팁 / 0주 · 키우는 환경). 주차별 팁은 왼쪽 1~8주차 목록 + 오른쪽 수정 카드.
// 주차별 사진은 받지 않는다(mj 결정). 0주는 식물 정보에서 오는 값이라 여기서는 보기만 한다.
// 서버 컴포넌트다. 훅을 쓰는 폼(GuideForm, GreetingsForm)만 클라이언트로 내려간다.
import Link from "next/link";
import type { SeasonWeeks } from "@/types/contracts";
import { AdminButton } from "./AdminButton";
import { ADMIN_CARD_CLASS } from "./AdminCard";
import { AdminListPanel } from "./AdminListPanel";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { GreetingsForm } from "./GreetingsForm";
import { GuideForm } from "./GuideForm";
import { PageHeader } from "./PageHeader";

const FORM_ID = "guide-form";

type Props = { seasonId: string; data: SeasonWeeks; week: number; tab: "tips" | "env" };

export function GuideView({ seasonId, data, week, tab }: Props) {
  const row = data.weeks.find((w) => w.week === week) ?? data.weeks[0];
  const href = (t: "tips" | "env", w?: number) => `/admin/guide?season=${seasonId}${t === "env" ? "&tab=env" : ""}${w ? `&week=${w}` : ""}`;
  return (
    <>
      <PageHeader
        title="싹싹레터"
        description={`${data.seasonNumber}기 · ${data.species.speciesName}`}
        action={
          tab === "tips" && (
            <AdminButton type="submit" form={FORM_ID}>
              저장
            </AdminButton>
          )
        }
      />
      <div>
        <AdminSegment label="싹싹레터 구분">
          <AdminSegmentLink href={href("tips", week)} active={tab === "tips"}>
            주차별 팁
          </AdminSegmentLink>
          <AdminSegmentLink href={href("env")} active={tab === "env"}>
            0주 · 키우는 환경
          </AdminSegmentLink>
        </AdminSegment>
      </div>
      {tab === "env" ? (
        <div className="flex flex-col gap-5">
          <Environment data={data} />
          <GreetingsForm key={seasonId} seasonId={seasonId} data={data} />
        </div>
      ) : (
        <div className="flex items-start gap-5">
          <AdminListPanel label="주차 목록" width={300}>
            {data.weeks.map((w) => {
              const on = w.week === row.week;
              return (
                <Link key={w.week} href={href("tips", w.week)} aria-current={on ? "true" : undefined} className={`flex flex-col gap-0.5 rounded-card px-3.5 py-3 ${on ? "bg-bg-brand-weak" : ""}`}>
                  <span className={`text-body-2-bold ${on ? "text-text-brand" : "text-text-primary"}`}>{w.week}주차</span>
                  <span className={`truncate text-caption-1-regular ${w.guideTitle ? "text-text-tertiary" : "text-text-disabled"}`}>{w.guideTitle ?? "비어 있어요"}</span>
                </Link>
              );
            })}
          </AdminListPanel>
          <GuideForm key={`${seasonId}-${row.week}`} formId={FORM_ID} seasonId={seasonId} row={row} greetingDefault={data.greetingDefaults.weeks[row.week - 1] ?? ""} />
        </div>
      )}
    </>
  );
}

function Environment({ data }: { data: SeasonWeeks }) {
  const s = data.species;
  const range = (a: number | null, b: number | null) => (a === null && b === null ? "-" : `${a ?? ""} ~ ${b ?? ""}℃`);
  const items: [string, string][] = [
    ["햇빛", s.sunlight ?? "-"],
    ["물 주기", `${s.waterIntervalDays}일마다`],
    ["흙", s.soil ?? "-"],
    ["적정 기온", range(s.tempMin, s.tempMax)],
    ["겨울 최저 기온", s.winterMin === null ? "-" : `${s.winterMin}℃`],
  ];
  return (
    <section className={ADMIN_CARD_CLASS}>
      <h2 className="text-title-3 text-text-primary">{s.speciesName} · 키우는 환경</h2>
      <AdminNotice tone="plain">
        이 값은 식물 정보에서 와요. 고치려면&nbsp;<Link href="/admin/species" className="underline">식물 정보</Link>에서 바꿔 주세요.
      </AdminNotice>
      <dl className="flex flex-col gap-3">
        {items.map(([k, v]) => (
          <div key={k} className="flex items-start gap-4">
            <dt className="w-[140px] shrink-0 text-label-medium text-text-secondary">{k}</dt>
            <dd className="text-body-2-regular text-text-primary">{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
