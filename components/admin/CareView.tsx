// Figma A-CT-01 (2018:2563). 이번 주 돌봄: 왼쪽 1~8주차 표 + 오른쪽 문구 수정·미리보기. 고른 주차는 ?week=.
// 서버 컴포넌트다. 훅을 쓰는 오른쪽 폼(CareForm)만 클라이언트로 내려간다.
import Link from "next/link";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import type { SeasonWeekRow } from "@/types/contracts";
import { AdminButton } from "./AdminButton";
import { AdminNotice } from "./AdminNotice";
import { AdminTable, AdminTd, AdminTh, AdminTr } from "./AdminTable";
import { CareForm } from "./CareForm";
import { PageHeader } from "./PageHeader";
import { weekPeriod } from "./season";

const FORM_ID = "care-form";

type Props = { seasonId: string; seasonNumber: number; weeks: SeasonWeekRow[]; week: number };

export function CareView({ seasonId, seasonNumber, weeks, week }: Props) {
  const row = weeks.find((w) => w.week === week) ?? weeks[0];
  return (
    <>
      <PageHeader
        title="이번 주 돌봄"
        description={`${seasonNumber}기 · 홈 배너에 주차마다 보여 줘요. 문구는 "~기록을 남겨 보세요"로 끝나게 써 주세요. 이미 누른 사람에게는 "다른 참여자의 기록도 구경해 보세요"가 나와요.`}
        action={
          <AdminButton type="submit" form={FORM_ID}>
            저장
          </AdminButton>
        }
      />
      <div className="flex items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <AdminTable caption="주차별 배너 문구">
            <thead>
              <tr>
                <AdminTh className="w-[90px]">주차</AdminTh>
                <AdminTh className="w-[150px]">기간</AdminTh>
                <AdminTh>배너 문구</AdminTh>
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <AdminTr key={w.week} selected={w.week === row.week}>
                  <AdminTd tone="strong">
                    <Link href={`/admin/care?season=${seasonId}&week=${w.week}`} aria-current={w.week === row.week ? "true" : undefined}>
                      {w.week}주차
                    </Link>
                  </AdminTd>
                  <AdminTd>{weekPeriod(w)}</AdminTd>
                  <AdminTd tone={w.careText ? "default" : "muted"} className="max-w-0 truncate">
                    {w.careText ?? "비어 있어요 · 이 주에는 배너가 보이지 않아요"}
                  </AdminTd>
                </AdminTr>
              ))}
            </tbody>
          </AdminTable>
          <div className="flex items-center gap-2 rounded-card border border-border-default bg-bg-default px-4 py-3">
            <AdminNotice tone="plain">시즌 시작 전에는 &quot;곧 시작해요&quot;, {SEASON_WEEKS}주차가 끝나면 &quot;시즌이 끝났어요&quot;가 자동으로 보여요.</AdminNotice>
          </div>
        </div>
        <CareForm key={`${seasonId}-${row.week}`} formId={FORM_ID} seasonId={seasonId} row={row} />
      </div>
    </>
  );
}
