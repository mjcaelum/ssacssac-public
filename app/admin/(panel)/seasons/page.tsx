// A-SS-01 시즌 목록 (Figma 2017:4616)
import Link from "next/link";
import { AdminBadge } from "@/components/admin/AdminBadge";
import { adminButtonClass } from "@/components/admin/AdminButton";
import { AdminNotice } from "@/components/admin/AdminNotice";
import { AdminTable, AdminTd, AdminTh, AdminTr } from "@/components/admin/AdminTable";
import { PageHeader } from "@/components/admin/PageHeader";
import { listSeasons } from "@/lib/server/queries/admin";
import { dotDate, stageLabel } from "@/components/admin/format";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import { phaseLabel } from "@/components/admin/season";

export default async function Page() {
  const seasons = await listSeasons();
  return (
    <>
      <PageHeader
        title="시즌 설정"
        description="시즌마다 신청 명단, 배송, 미션, 싹싹레터를 따로 관리해요"
        action={
          <Link href="/admin/seasons/new" className={adminButtonClass("primary", "m")}>
            새 시즌 만들기
          </Link>
        }
      />
      <AdminNotice>{phaseLabel.active}인 시즌은 항상 하나예요. 기간이 겹치는 시즌은 저장할 수 없어요.</AdminNotice>
      <AdminTable caption="시즌 목록">
        <thead>
          <tr>
            <AdminTh className="w-[110px]">시즌</AdminTh>
            <AdminTh className="w-[130px]">상태</AdminTh>
            <AdminTh className="w-[160px]">씨앗</AdminTh>
            <AdminTh className="w-[180px]">시작일 (1주차)</AdminTh>
            <AdminTh className="w-[180px]">끝나는 날 ({SEASON_WEEKS}주차)</AdminTh>
            <AdminTh className="w-[120px]">신청자</AdminTh>
            <AdminTh>{stageLabel.received}</AdminTh>
          </tr>
        </thead>
        <tbody>
          {seasons.map((s) => (
            <AdminTr key={s.id} selected={s.phase === "active"}>
              <AdminTd tone="strong">
                <Link href={`/admin/seasons/${s.id}`} className="underline-offset-4 hover:underline">
                  {s.number}기
                </Link>
              </AdminTd>
              <AdminTd>
                <AdminBadge tone={s.phase === "active" ? "success" : "neutral"}>{phaseLabel[s.phase]}</AdminBadge>
              </AdminTd>
              <AdminTd>{s.speciesName}</AdminTd>
              <AdminTd>{dotDate(s.startDate)}</AdminTd>
              <AdminTd>{dotDate(s.endDate)}</AdminTd>
              <AdminTd>{s.applicantCount}</AdminTd>
              <AdminTd tone={s.receivedCount ? "default" : "muted"}>{s.receivedCount || "-"}</AdminTd>
            </AdminTr>
          ))}
        </tbody>
      </AdminTable>
    </>
  );
}
