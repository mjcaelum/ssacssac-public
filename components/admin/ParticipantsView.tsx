"use client";
// Figma A-EV-02 (2378:12660). 환경활동 참여 확인: CSV 양식·업로드(전화번호로 맞춤), 한 명씩 확인, 전체/확인 전/확인됨.
// 시안의 "인증완료"는 사용자 화면과 맞춰 "참여완료"로 쓴다(05-open-questions V6).
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent } from "react";
import { parsePhoneCsv } from "@/lib/domain/csv";
import { maskPhone, normalizePhone } from "@/lib/domain/phone";
import type { ParticipantCsvResult, ParticipantFilter, ParticipantList, ParticipantRow } from "@/types/contracts";
import { AdminBadge } from "./AdminBadge";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { CursorPager } from "./CursorPager";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminEmptyRow, AdminTable, AdminTd, AdminTh } from "./AdminTable";
import { AdminToolbar } from "./AdminToolbar";
import { PageHeader } from "./PageHeader";
import { readCsvText } from "./csv-file";
import { confirmParticipants, downloadParticipantsCsv, unconfirmParticipant, uploadParticipantsCsv } from "./api";
import { adminHref } from "./href";
import { safely } from "./useAdminAction";

const PREVIEW_ROWS = 50; // CSV 미리보기에 보여 줄 줄 수(한 쪽 행 수 ADMIN_PAGE와는 별개)
const methodLabel = { manual: "직접 확인", onsite: "현장 명단", csv: "CSV" } as const;

type Preview = { fileText: string; rows: { line: number; phone: string; valid: boolean; dup: boolean }[] };
type Result = ParticipantCsvResult & { total: number };

export function ParticipantsView({ data, filter, q, cursor }: { data: ParticipantList; filter: ParticipantFilter; q: string; cursor?: string }) {
  const { activity, counts, items: rows } = data;
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [showUnmatched, setShowUnmatched] = useState(false);

  const href = (f: ParticipantFilter, c?: string) => adminHref(`/admin/activities/${activity.id}/participants`, { filter: f !== "all" ? f : null, q, cursor: c });

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    setResult(null);
    const text = await readCsvText(file);
    const parsed = parsePhoneCsv(text);
    if (!parsed || parsed.length === 0) return setError('CSV 형식을 확인해 주세요. 첫 줄에 "전화번호" 칸이 있어야 해요. (양식 받기로 내려받을 수 있어요)');
    const seen = new Set<string>();
    setPreview({
      fileText: text,
      rows: parsed.map((r) => {
        const dup = r.valid && seen.has(r.phone);
        seen.add(r.phone);
        return { ...r, dup };
      }),
    });
  }

  async function upload() {
    if (!preview || busy) return;
    setBusy(true);
    const total = preview.rows.length;
    const res = await safely(() => uploadParticipantsCsv(activity.id, preview.fileText));
    setBusy(false);
    setPreview(null);
    if (!res.ok) return setError(res.message);
    setResult({ ...res, total });
    setShowUnmatched(false);
    router.refresh();
  }

  async function act(r: ParticipantRow) {
    if (busy) return;
    setBusy(true);
    setError(null);
    setResult(null);
    const res = await safely(() => (r.confirmedAt ? unconfirmParticipant(activity.id, r.user.id) : confirmParticipants(activity.id, [r.user.id], "manual")));
    setBusy(false);
    if (!res.ok) return setError(res.message);
    router.refresh();
  }

  // 양식: 지금 신청한 사람 명단이 채워진 CSV(엑셀용 BOM을 붙여 내려받는다)
  async function downloadTemplate() {
    setError(null);
    const res = await safely(() => downloadParticipantsCsv(activity.id));
    if (!res.ok) return setError(res.message);
    const url = URL.createObjectURL(new Blob(["﻿", res.csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = res.filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000); // 바로 해제하면 일부 브라우저에서 내려받기가 끊긴다
  }

  const bad = preview?.rows.filter((r) => !r.valid || r.dup).length ?? 0;

  return (
    <>
      <PageHeader
        title={`참여 확인 · ${activity.title}`}
        description="신청 폼 응답이나 현장 명단으로 참여를 확인해요. 확인하면 참여자의 MY 환경활동에 ‘참여완료’로 보여요"
        action={
          <>
            <AdminButton variant="secondary" onClick={downloadTemplate}>
              CSV 양식 받기
            </AdminButton>
            <AdminButton variant="secondary" onClick={() => fileRef.current?.click()} disabled={busy}>
              CSV 업로드
            </AdminButton>
            <input ref={fileRef} type="file" accept=".csv" onChange={onFile} hidden aria-label="참여 확인 CSV 파일" />
            <Link href={href("pending")} className={adminButtonClass("primary", "m")}>
              개별 확인
            </Link>
          </>
        }
      />
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      {result && (
        <>
          <AdminNotice
            icon="check"
            action={
              result.unmatched.length > 0 && (
                <button type="button" onClick={() => setShowUnmatched((v) => !v)} className="text-label-medium text-text-secondary">
                  {showUnmatched ? "닫기" : "다른 행 보기"}
                </button>
              )
            }
          >
            업로드 완료: {result.total}줄 중 {result.matched}명을 참여완료로 확인했어요.
            {result.unmatched.length > 0 && ` ${result.unmatched.length}줄은 이어지지 않았어요(번호가 회원 정보와 다르거나 겹쳐요).`}
          </AdminNotice>
          {showUnmatched && (
            <AdminTable caption="이어지지 않은 행">
              <thead>
                <tr>
                  <AdminTh className="w-[120px]">줄 번호</AdminTh>
                  <AdminTh>전화번호</AdminTh>
                </tr>
              </thead>
              <tbody>
                {result.unmatched.map((u) => (
                  <tr key={u.row}>
                    <AdminTd tone="strong">{u.row}행</AdminTd>
                    <AdminTd>{u.phone}</AdminTd>
                  </tr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </>
      )}

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "신청", value: counts.applied, tone: "text-text-primary" },
          { label: "참여 확인", value: counts.confirmed, tone: "text-text-brand" },
          { label: "확인 전", value: counts.pending, tone: "text-text-primary" },
        ].map((c) => (
          <div key={c.label} className="flex flex-col gap-1 rounded-card border border-border-default bg-bg-default px-5 py-5">
            <span className="text-label-medium text-text-tertiary">{c.label}</span>
            <span className={`text-title-1 ${c.tone}`}>{c.value}명</span>
          </div>
        ))}
      </div>

      <AdminToolbar action={`/admin/activities/${activity.id}/participants`} hidden={{ filter: filter !== "all" ? filter : null }} q={q} placeholder="이름 또는 전화번호 뒷자리" ariaLabel="이름 또는 전화번호 뒷자리 검색">
        <AdminSegment label="참여 확인 필터">
          <AdminSegmentLink href={href("all")} active={filter === "all"}>
            전체
          </AdminSegmentLink>
          <AdminSegmentLink href={href("pending")} active={filter === "pending"}>
            확인 전
          </AdminSegmentLink>
          <AdminSegmentLink href={href("confirmed")} active={filter === "confirmed"}>
            확인됨
          </AdminSegmentLink>
        </AdminSegment>
      </AdminToolbar>

      <AdminTable caption="신청자 목록">
        <thead>
          <tr>
            <AdminTh className="w-[200px]">이름</AdminTh>
            <AdminTh className="w-[200px]">전화번호</AdminTh>
            <AdminTh>소모임</AdminTh>
            <AdminTh className="w-[160px]">참여</AdminTh>
            <AdminTh>확인 방법</AdminTh>
            <AdminTh className="w-[130px]" srLabel="확인" />
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <AdminEmptyRow cols={6}>{q ? "찾는 신청자가 없어요" : "신청자가 없어요"}</AdminEmptyRow>
          )}
          {rows.map((r) => (
            <tr key={r.user.id}>
              <AdminTd tone="strong">{r.user.nickname}</AdminTd>
              <AdminTd>{r.phone ? maskPhone(normalizePhone(r.phone)) : "-"}</AdminTd>
              <AdminTd tone={r.groupName ? "default" : "muted"}>{r.groupName ?? "-"}</AdminTd>
              <AdminTd>{r.confirmedAt ? <AdminBadge tone="success">참여완료</AdminBadge> : <AdminBadge>확인 전</AdminBadge>}</AdminTd>
              <AdminTd tone={r.confirmMethod ? "default" : "muted"}>{r.confirmMethod ? methodLabel[r.confirmMethod] : "-"}</AdminTd>
              <AdminTd className="text-right">
                <AdminButton variant={r.confirmedAt ? "secondary" : "primary"} size="s" disabled={busy} aria-label={`${r.user.nickname} ${r.confirmedAt ? "확인 취소" : "참여 확인"}`} onClick={() => act(r)}>
                  {r.confirmedAt ? "확인 취소" : "참여 확인"}
                </AdminButton>
              </AdminTd>
            </tr>
          ))}
        </tbody>
      </AdminTable>
      <CursorPager first={cursor ? href(filter) : undefined} next={data.nextCursor ? href(filter, data.nextCursor) : undefined} />

      <AdminDialog open={preview !== null} onClose={() => !busy && setPreview(null)} title="이 파일로 확인할까요?">
        {preview && (
          <>
            <p className="text-body-2-regular text-text-secondary">
              {preview.rows.length}줄을 읽었어요.
              {bad > 0 ? ` ${bad}줄은 전화번호 형식이 틀리거나 겹쳐요. 올리면 ‘못 이은 줄’로 알려 드려요.` : " 전화번호로 회원을 찾아 참여완료로 바꿔요."}
            </p>
            <ul className="mt-3 max-h-[220px] overflow-auto rounded-lg bg-bg-subtle px-3.5 py-2 text-body-2-regular text-text-secondary">
              {preview.rows.slice(0, PREVIEW_ROWS).map((r) => (
                <li key={r.line} className="flex justify-between gap-3 py-0.5">
                  <span>
                    {r.line}행 · {r.valid ? maskPhone(r.phone) : r.phone}
                  </span>
                  {!r.valid ? <span className="text-text-danger">형식 오류</span> : r.dup ? <span className="text-text-danger">중복</span> : null}
                </li>
              ))}
              {preview.rows.length > PREVIEW_ROWS && <li className="py-0.5 text-text-tertiary">… 외 {preview.rows.length - PREVIEW_ROWS}줄</li>}
            </ul>
            <div className="mt-6 flex justify-end gap-2">
              <AdminButton variant="secondary" onClick={() => setPreview(null)} disabled={busy}>
                취소
              </AdminButton>
              <AdminButton onClick={upload} disabled={busy}>
                {busy ? "올리는 중…" : "올리기"}
              </AdminButton>
            </div>
          </>
        )}
      </AdminDialog>
    </>
  );
}
