// Figma A-EV-01 (2378:12533, 정원(선택) 포함). 환경활동: 왼쪽 목록 + 오른쪽 수정 카드. 고른 활동은 주소(/admin/activities/[id], /new).
// 서버 컴포넌트다. 훅을 쓰는 수정 카드(ActivityEditor)만 클라이언트로 내려간다.
import Link from "next/link";
import { todaySeoul } from "@/lib/domain/dates";
import { isActivityOpen } from "@/lib/domain/groups";
import { ActivityEditor } from "./ActivityEditor";
import { ActivityThumb } from "./ActivityThumb";
import { AdminBadge } from "./AdminBadge";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { AdminListEmpty, AdminListHeading, AdminListPanel, AdminListTitle, AdminPlaceholder } from "./AdminListPanel";
import { PageHeader } from "./PageHeader";
import { shortDate } from "./format";
import type { ActivityAdminRow, ActivityForm } from "@/types/contracts";

const FORM_ID = "activity-form";

function status(a: Pick<ActivityAdminRow, "visible" | "recruitStart" | "recruitEnd">, today: string) {
  if (isActivityOpen(a, today)) return { label: "모집 중", tone: "success" as const };
  if (!a.visible) return { label: "숨김", tone: "neutral" as const };
  if (today < a.recruitStart) return { label: "예정", tone: "warning" as const };
  return { label: "마감", tone: "neutral" as const };
}

export function ActivitiesView({ rows, selectedId, detail }: { rows: ActivityAdminRow[]; selectedId: string | null; detail: ActivityForm | null }) {
  const today = todaySeoul();
  const isNew = selectedId === "new";
  return (
    <>
      <PageHeader
        title="환경활동"
        description="등록한 활동은 모임장이 하나를 골라 소모임에 보여 줘요. 신청은 등록한 링크로 이어져요"
        action={
          <>
            <Link href="/admin/activities/new" className={adminButtonClass("secondary", "m")}>
              활동 추가
            </Link>
            {detail && (
              <Link href={`/admin/activities/${detail.id}/participants`} className={adminButtonClass("secondary", "m")}>
                참여 확인하기
              </Link>
            )}
            {(detail || isNew) && (
              <AdminButton type="submit" form={FORM_ID}>
                저장
              </AdminButton>
            )}
          </>
        }
      />
      <div className="flex items-start gap-5">
        <AdminListPanel label="활동 목록" width={400}>
          <AdminListHeading>활동 {rows.length}개</AdminListHeading>
          {rows.length === 0 && <AdminListEmpty>활동이 없어요</AdminListEmpty>}
          {rows.map((a) => {
            const on = a.id === selectedId;
            const st = status(a, today);
            return (
              <Link key={a.id} href={`/admin/activities/${a.id}`} aria-current={on ? "true" : undefined} className={`flex items-center gap-3 rounded-card px-3.5 py-3 ${on ? "bg-bg-brand-weak" : ""}`}>
                <ActivityThumb src={a.imageUrl} size={44} />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <AdminListTitle on={on}>{a.title}</AdminListTitle>
                  <span className="truncate text-caption-1-regular text-text-tertiary">
                    {a.startsOn ? `${shortDate(a.startsOn)} · ` : ""}모집 {shortDate(a.recruitStart)} ~ {a.recruitEnd ? shortDate(a.recruitEnd) : "상시 모집"}
                  </span>
                </span>
                <AdminBadge tone={st.tone}>{st.label}</AdminBadge>
              </Link>
            );
          })}
        </AdminListPanel>
        <div className="min-w-0 flex-1">
          {detail || isNew ? (
            <ActivityEditor key={detail?.id ?? "new"} formId={FORM_ID} row={detail} groupCount={rows.find((r) => r.id === detail?.id)?.groupCount ?? 0} />
          ) : (
            <AdminPlaceholder>왼쪽에서 활동을 고르거나 활동 추가를 눌러 주세요.</AdminPlaceholder>
          )}
        </div>
      </div>
    </>
  );
}
