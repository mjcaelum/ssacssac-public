"use client";
// Figma A-GR-01 (2378:12796). 소모임 관리: 운영 중 / 닫힌 모임 탭, 검색, 숨기기·숨김 풀기, 삭제(확인 팝업). 모임을 직접 운영하지는 않는다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconImage } from "@/components/icons";
import { GROUP_CLOSED_KEEP_DAYS } from "@/lib/domain/constants";
import { AdminBadge } from "./AdminBadge";
import { AdminButton } from "./AdminButton";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { CursorPager } from "./CursorPager";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminEmptyRow, AdminTable, AdminTd, AdminTh, AdminTr } from "./AdminTable";
import { AdminToolbar } from "./AdminToolbar";
import { PageHeader } from "./PageHeader";
import type { AdminGroupRow } from "@/types/contracts";
import { seoulShortDate } from "./format";
import { adminDeleteGroup, adminSetGroupHidden } from "./api";
import { adminHref } from "./href";
import { useAdminAction } from "./useAdminAction";

type Props = { tab: "open" | "closed"; rows: AdminGroupRow[]; q: string; cursor?: string; nextCursor: string | null };

function Status({ r }: { r: AdminGroupRow }) {
  if (r.hiddenAt) return <AdminBadge>숨김</AdminBadge>;
  if (r.reportCount > 0) return <AdminBadge tone="danger">신고 {r.reportCount}건</AdminBadge>;
  return r.closesAt ? <AdminBadge>닫힘</AdminBadge> : <AdminBadge tone="success">운영 중</AdminBadge>;
}

export function GroupsAdminView({ tab, rows, q, cursor, nextCursor }: Props) {
  const router = useRouter();
  const [target, setTarget] = useState<AdminGroupRow | null>(null);
  const { pending, error, done, setError, setDone, run } = useAdminAction();

  const href = (t: "open" | "closed", c?: string) => adminHref("/admin/groups", { tab: t === "closed" ? "closed" : null, q, cursor: c });

  async function toggleHidden(r: AdminGroupRow) {
    if (pending) return;
    const res = await run(() => adminSetGroupHidden(r.id, !r.hiddenAt), {
      start: "both",
      done: r.hiddenAt ? "숨김을 풀었어요." : "모임을 숨겼어요. 멤버와 운영자만 볼 수 있어요.",
    });
    if (!res) return;
    router.refresh();
  }

  async function remove() {
    if (!target || pending) return;
    const res = await run(() => adminDeleteGroup(target.id), { done: `"${target.name}" 모임을 삭제했어요.`, clearErrorOnOk: false });
    if (!res) return;
    setTarget(null);
    router.refresh();
  }
  const close = () => {
    if (pending) return;
    setTarget(null);
    setError(null);
  };

  return (
    <>
      <PageHeader title="소모임 관리" description="유저가 만든 모임을 살펴요. 문제가 있는 모임은 숨기거나 삭제해요" />
      {done && <AdminNotice icon="check">{done}</AdminNotice>}
      {error && !target && <AdminNotice tone="danger">{error}</AdminNotice>}
      <AdminToolbar action="/admin/groups" hidden={{ tab: tab === "closed" ? "closed" : null }} q={q} placeholder="모임 이름 또는 모임장" ariaLabel="모임 이름 또는 모임장 검색">
        <AdminSegment label="소모임 관리 탭">
          <AdminSegmentLink href={href("open")} active={tab === "open"}>
            운영 중
          </AdminSegmentLink>
          <AdminSegmentLink href={href("closed")} active={tab === "closed"}>
            닫힌 모임
          </AdminSegmentLink>
        </AdminSegment>
      </AdminToolbar>

      <AdminTable caption={tab === "closed" ? "닫힌 모임 목록" : "운영 중인 모임 목록"}>
        <thead>
          <tr>
            <AdminTh className="w-[72px]" srLabel="사진" />
            <AdminTh className="w-[150px]">모임 이름</AdminTh>
            <AdminTh>식물 · 소개</AdminTh>
            <AdminTh className="w-[150px]">상태</AdminTh>
            <AdminTh className="w-[120px]">모임장</AdminTh>
            <AdminTh className="w-[90px]">멤버</AdminTh>
            <AdminTh className="w-[190px]" srLabel="숨기기 · 삭제" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <AdminEmptyRow cols={7}>{q ? "찾는 모임이 없어요" : tab === "closed" ? "닫힌 모임이 없어요" : "운영 중인 모임이 없어요"}</AdminEmptyRow>
          )}
          {rows.map((r) => (
            <AdminTr key={r.id} selected={r.reportCount > 0 && !r.hiddenAt}>
              <AdminTd className="h-[68px]">
                <div className="flex size-11 items-center justify-center overflow-hidden rounded-lg bg-primitive-grey-200">
                  <IconImage className="size-4 text-icon-subtle" aria-hidden />
                </div>
              </AdminTd>
              <AdminTd tone="strong" className="truncate">
                {r.name}
              </AdminTd>
              <AdminTd>
                <span className="line-clamp-2">
                  {r.speciesName ? `${r.speciesName} · ` : ""}
                  {r.intro}
                </span>
              </AdminTd>
              <AdminTd>
                <Status r={r} />
                {tab === "closed" && r.closesAt && <p className="mt-0.5 text-caption-1-regular text-text-tertiary">{seoulShortDate(r.closesAt)} 삭제 예정</p>}
              </AdminTd>
              <AdminTd className="truncate">{r.leader.nickname}</AdminTd>
              <AdminTd>
                {r.memberCount}/{r.capacity}
              </AdminTd>
              <AdminTd className="whitespace-nowrap">
                <div className="flex gap-2">
                  <AdminButton variant="secondary" size="s" disabled={pending} aria-label={`${r.name} ${r.hiddenAt ? "숨김 풀기" : "숨기기"}`} onClick={() => toggleHidden(r)}>
                    {r.hiddenAt ? "숨김 풀기" : "숨기기"}
                  </AdminButton>
                  <AdminButton
                    variant="dangerOutline"
                    size="s"
                    aria-label={`${r.name} 삭제`}
                    onClick={() => {
                      setError(null);
                      setDone(null);
                      setTarget(r);
                    }}
                  >
                    삭제
                  </AdminButton>
                </div>
              </AdminTd>
            </AdminTr>
          ))}
        </tbody>
      </AdminTable>
      <CursorPager first={cursor ? href(tab) : undefined} next={nextCursor ? href(tab, nextCursor) : undefined} />
      {tab === "open" && <p className="text-caption-1-regular text-text-tertiary">닫힌 모임은 닫은 지 {GROUP_CLOSED_KEEP_DAYS}일 뒤 자동으로 지워져요.</p>}

      <AdminConfirmDialog open={target !== null} onClose={close} title="모임을 삭제할까요?" error={error} pending={pending} confirmLabel={pending ? "삭제 중…" : "삭제"} onConfirm={remove}>
        {target && (
          <>
            <p className="text-body-2-regular text-text-secondary">모임의 글과 댓글이 모두 지워져요. 되돌릴 수 없어요.</p>
            <div className="mt-3 rounded-lg bg-bg-subtle px-3.5 py-3">
              <p className="text-label-bold text-text-primary">{target.name}</p>
              <p className="mt-0.5 text-body-2-regular text-text-secondary">
                모임장 {target.leader.nickname} · 멤버 {target.memberCount}명
              </p>
            </div>
          </>
        )}
      </AdminConfirmDialog>
    </>
  );
}
