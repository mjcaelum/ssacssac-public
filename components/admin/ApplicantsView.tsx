"use client";
// Figma A-AP-01 (2018:2016). 신청 명단. CSV는 파일 내용을 그대로 서버(importApplicantsCsv)에 넘기고 결과만 보여 준다. 화면에서 파싱하지 않는다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { AdminBadge } from "./AdminBadge";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { AdminField } from "./AdminCard";
import { AdminInput } from "./AdminInput";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminSelect } from "./AdminSelect";
import { AdminToolbar } from "./AdminToolbar";
import { AdminEmptyRow, AdminTable, AdminTd, AdminTh, AdminTr } from "./AdminTable";
import { PageHeader } from "./PageHeader";
import { importApplicantsCsv, saveApplicant, unlinkApplicant } from "./api";
import { readCsvText } from "./csv-file";
import { adminHref } from "./href";
import { safely, useAdminAction } from "./useAdminAction";
import { lastPageOf, stageLabel } from "./format";
import { APPLICANT_NAME_MAX } from "@/lib/domain/constants";
import type { ApplicantList, ApplicantRow, CsvImportResult as ImportResult } from "@/types/contracts";

const TEMPLATE_HREF = `data:text/csv;charset=utf-8,${encodeURIComponent("﻿이름,전화번호,씨앗 종류\n")}`;

type Props = {
  seasonId: string;
  seasonNumber: number;
  data: ApplicantList;
  speciesOptions: { id: string; name: string }[];
  q: string;
  matched: "1" | "0" | null;
  page: number;
};

type Upload = { state: "busy" } | { state: "failed"; message: string } | { state: "done"; result: ImportResult };

export function ApplicantsView({ seasonId, seasonNumber, data, speciesOptions, q, matched, page }: Props) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [editing, setEditing] = useState<ApplicantRow | "new" | null>(null);
  const [unlinking, setUnlinking] = useState<ApplicantRow | null>(null);
  const [unlinkError, setUnlinkError] = useState<string | null>(null);
  const [unlinkPending, setUnlinkPending] = useState(false);
  const [unlinkChanged, setUnlinkChanged] = useState<string | null>(null);

  async function onUnlink() {
    if (!unlinking) return;
    setUnlinkPending(true);
    setUnlinkError(null);
    setUnlinkChanged(null);
    const res = await safely(() => unlinkApplicant(seasonId, unlinking.id, unlinking.linkedUserId ?? ""));
    setUnlinkPending(false);
    // 옛 줄 정보로 다시 눌러 봐야 같은 오류라, 팝업을 닫고 새 표에서 다시 열게 한다 (QA TL N2)
    if (!res.ok && res.code === "APPLICATION_CHANGED") setUnlinkChanged(res.message);
    else if (!res.ok) return setUnlinkError(res.message);
    setUnlinking(null);
    router.refresh();
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 파일을 다시 골라도 change가 나게
    if (!file) return;
    setUpload({ state: "busy" });
    const text = await readCsvText(file);
    const res = await safely(() => importApplicantsCsv(seasonId, text));
    if (res.ok) {
      setUpload({ state: "done", result: res });
      router.refresh();
    } else {
      setUpload({ state: "failed", message: `${res.message} (첫 줄은 이름, 전화번호, 씨앗 종류)` });
    }
  }

  const href = (next: { matched?: "1" | "0" | null; page?: number }) =>
    adminHref("/admin/applicants", { season: seasonId, q, matched: next.matched === undefined ? matched : next.matched, page: next.page && next.page > 1 ? next.page : undefined });
  const { counts } = data;
  const lastPage = lastPageOf(data.total);

  return (
    <>
      <PageHeader
        title="신청 명단"
        description={`${seasonNumber}기 · 구글 폼 응답을 CSV로 내려받아 올려 주세요`}
        action={
          <>
            <a href={TEMPLATE_HREF} download="신청명단-양식.csv" className={adminButtonClass("secondary", "m")}>
              CSV 양식 받기
            </a>
            <AdminButton variant="secondary" onClick={() => fileRef.current?.click()} disabled={upload?.state === "busy"}>
              CSV 업로드
            </AdminButton>
            <input ref={fileRef} type="file" accept=".csv" onChange={onFile} hidden aria-label="신청 명단 CSV 파일" />
            <AdminButton onClick={() => setEditing("new")}>개별 추가</AdminButton>
          </>
        }
      />
      {unlinkChanged && <AdminNotice tone="danger">{unlinkChanged}</AdminNotice>}
      {upload?.state === "busy" && <AdminNotice>올리는 중이에요…</AdminNotice>}
      {upload?.state === "failed" && <AdminNotice tone="danger">{upload.message}</AdminNotice>}
      {upload?.state === "done" && (
        <>
          <AdminNotice tone={upload.result.errors.length > 0 ? "danger" : "brand"} icon={upload.result.errors.length > 0 ? "info" : "check"}>
            {upload.result.errors.length > 0
              ? `아무도 추가하지 않았어요. 아래 ${upload.result.errors.length}행을 고친 뒤 파일 전체를 다시 올려 주세요.`
              : `업로드 완료: ${upload.result.inserted}명 추가${upload.result.updated > 0 ? `, ${upload.result.updated}명 수정` : ""}`}
          </AdminNotice>
          {upload.result.errors.length > 0 && (
            <AdminTable caption="고칠 행">
              <thead>
                <tr>
                  <AdminTh className="w-[120px]">줄 번호</AdminTh>
                  <AdminTh>이유</AdminTh>
                </tr>
              </thead>
              <tbody>
                {upload.result.errors.map((er) => (
                  <AdminTr key={er.line}>
                    <AdminTd tone="strong">{er.line}행</AdminTd>
                    <AdminTd>{er.reason}</AdminTd>
                  </AdminTr>
                ))}
              </tbody>
            </AdminTable>
          )}
        </>
      )}
      <div className="flex gap-4">
        {[
          ["신청자", counts.all, ""],
          ["앱 연결됨", counts.matched, "text-text-brand"],
          ["앱 연결 안 됨", counts.unmatched, ""],
        ].map(([label, n, color]) => (
          <div key={label} className="flex min-w-0 flex-1 flex-col gap-1 rounded-card border border-border-default bg-bg-default p-5">
            <p className="text-label-medium text-text-tertiary">{label}</p>
            <p className={`text-title-1 ${color || "text-text-primary"}`}>{n}명</p>
          </div>
        ))}
      </div>
      <AdminToolbar action="/admin/applicants" hidden={{ season: seasonId, matched }} q={q} placeholder="이름 또는 전화번호 뒷자리" ariaLabel="이름 또는 전화번호 뒷자리 검색">
        <AdminSegment label="앱 연결 상태">
          <AdminSegmentLink href={href({ matched: null })} active={!matched}>
            전체
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ matched: "1" })} active={matched === "1"}>
            앱 연결됨
          </AdminSegmentLink>
          <AdminSegmentLink href={href({ matched: "0" })} active={matched === "0"}>
            연결 안 됨
          </AdminSegmentLink>
        </AdminSegment>
      </AdminToolbar>
      <AdminTable caption="신청 명단">
        <thead>
          <tr>
            <AdminTh className="w-[160px]">이름</AdminTh>
            <AdminTh className="w-[200px]">전화번호</AdminTh>
            <AdminTh className="w-[160px]">씨앗</AdminTh>
            <AdminTh className="w-[180px]">앱 연결</AdminTh>
            <AdminTh>배송 단계</AdminTh>
            <AdminTh className="w-[190px]" srLabel="수정, 연결 풀기" />
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 && (
            <AdminEmptyRow cols={6}>
              {page > 1 ? (
                <>
                  이 쪽에는 신청자가 없어요. <Link href={href({ page: 1 })} className="underline">첫 쪽으로</Link>
                </>
              ) : q || matched ? "조건에 맞는 신청자가 없어요" :"아직 신청자가 없어요. CSV를 올리거나 개별 추가로 넣어 주세요"}
            </AdminEmptyRow>
          )}
          {data.rows.map((r) => (
            <AdminTr key={r.id}>
              <AdminTd tone="strong">{r.name}</AdminTd>
              <AdminTd>{r.phoneMasked}</AdminTd>
              <AdminTd>{r.speciesName}</AdminTd>
              <AdminTd>
                <AdminBadge tone={r.matched ? "success" : "neutral"}>{r.matched ? "연결됨" : "연결 안 됨"}</AdminBadge>
              </AdminTd>
              <AdminTd>{stageLabel[r.stage]}</AdminTd>
              <AdminTd className="text-right">
                <div className="flex justify-end gap-2">
                  {r.matched && (
                    <AdminButton variant="secondary" size="s" onClick={() => { setUnlinkError(null); setUnlinkChanged(null); setUnlinking(r); }} aria-label={`${r.name} 연결 풀기`}>
                      연결 풀기
                    </AdminButton>
                  )}
                  <AdminButton variant="secondary" size="s" onClick={() => setEditing(r)} aria-label={`${r.name} 수정`}>
                    수정
                  </AdminButton>
                </div>
              </AdminTd>
            </AdminTr>
          ))}
        </tbody>
      </AdminTable>
      {lastPage > 1 && (
        <nav aria-label="페이지" className="flex items-center justify-center gap-3 text-label-medium text-text-secondary">
          {page > 1 && <Link href={href({ page: page - 1 })}>이전</Link>}
          <span>
            {page} / {lastPage}
          </span>
          {page < lastPage && <Link href={href({ page: page + 1 })}>다음</Link>}
        </nav>
      )}
      <AdminDialog open={unlinking !== null} onClose={() => setUnlinking(null)} title="연결을 풀까요?">
        <p className="text-body-2 text-text-secondary">이 신청과 앱 계정의 연결이 풀리고, 그 계정이 입력한 이름·전화번호도 지워져요. 배송 단계와 이미 만든 씨앗 식물은 그대로예요.</p>
        {unlinkError && <AdminNotice tone="danger">{unlinkError}</AdminNotice>}
        <div className="mt-6 flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={() => setUnlinking(null)}>
            취소
          </AdminButton>
          <AdminButton variant="danger" onClick={onUnlink} disabled={unlinkPending}>
            연결 풀기
          </AdminButton>
        </div>
      </AdminDialog>
      <ApplicantDialog
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        row={editing}
        seasonId={seasonId}
        speciesOptions={speciesOptions}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function ApplicantDialog({ row, seasonId, speciesOptions, onClose }: { row: ApplicantRow | "new" | null; seasonId: string; speciesOptions: { id: string; name: string }[]; onClose: () => void }) {
  const router = useRouter();
  const { pending, error, run } = useAdminAction();
  const edit = row && row !== "new" ? row : null;

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const res = await run(
      () =>
        saveApplicant(seasonId, {
          id: edit?.id,
          name: String(f.get("name")).trim(),
          // 잠긴(disabled) 칸은 FormData에 없어 null이 온다
          phone: String(f.get("phone") ?? "").trim() || undefined,
          speciesId: String(f.get("speciesId")),
        }),
      { start: "error" },
    );
    if (!res) return;
    onClose();
    router.refresh();
  }

  return (
    <AdminDialog open={row !== null} onClose={onClose} title={edit ? "신청자 수정" : "신청자 개별 추가"}>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <AdminField label="이름" htmlFor="ap-name" labelWidth="w-[80px]">
          <AdminInput id="ap-name" name="name" required maxLength={APPLICANT_NAME_MAX} defaultValue={edit?.name} autoFocus />
        </AdminField>
        <AdminField label="전화번호" htmlFor="ap-phone" labelWidth="w-[80px]" hint={edit?.stage === "received" ? `지금 ${edit.phoneMasked}. 받은 뒤에는 번호를 바꿀 수 없어요.` : edit ? `지금 ${edit.phoneMasked}. 바꿀 때만 새 번호를 입력해요.` : "하이픈은 있어도 없어도 돼요."}>
          <AdminInput id="ap-phone" name="phone" type="tel" inputMode="tel" pattern="[0-9+\-\s]{9,17}" title="전화번호 형식으로 입력해 주세요" required={!edit} disabled={edit?.stage === "received"} placeholder="010-0000-0000" />
        </AdminField>
        <AdminField label="씨앗 종류" htmlFor="ap-species" labelWidth="w-[80px]">
          <AdminSelect id="ap-species" name="speciesId" required defaultValue={speciesOptions.find((o) => o.name === edit?.speciesName)?.id ?? ""}>
            <option value="" disabled>
              씨앗 종류를 골라 주세요
            </option>
            {speciesOptions.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </AdminSelect>
        </AdminField>
        {error && <AdminNotice tone="danger">{error}</AdminNotice>}
        <div className="mt-2 flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={onClose}>
            취소
          </AdminButton>
          <AdminButton type="submit" disabled={pending}>
            저장
          </AdminButton>
        </div>
      </form>
    </AdminDialog>
  );
}
