"use client";
// Figma A-DL-01 (2018:2272). 배송 관리. 여러 명을 바꾸는 동작은 건수를 보여 주고 확인받은 뒤 실행한다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { DeliveryList, DeliveryRow, Stage } from "@/types/contracts";
import { Checkbox } from "@/components/ui/Checkbox";
import { DELIVERY_LATE_DAYS } from "@/lib/domain/constants";
import { AdminBadge } from "./AdminBadge";
import { AdminButton } from "./AdminButton";
import { AdminDialog } from "./AdminDialog";
import { AdminField } from "./AdminCard";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentLink } from "./AdminSegmentItem";
import { AdminSelect } from "./AdminSelect";
import { AdminEmptyRow, AdminTable, AdminTd, AdminTh, AdminTr } from "./AdminTable";
import { AdminToolbar } from "./AdminToolbar";
import { PageHeader } from "./PageHeader";
import { setStage, setStageBulk } from "./api";
import { shortDate, stageLabel, stages } from "./format";
import { adminHref } from "./href";
import { useAdminAction } from "./useAdminAction";

type Bulk = "preparing" | "shipped";
type Props = { seasonId: string; seasonNumber: number; data: DeliveryList; stage: Stage | null; q: string };

export function DeliveryView({ seasonId, seasonNumber, data, stage, q }: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulk, setBulk] = useState<Bulk | null>(null);
  const [fixing, setFixing] = useState<DeliveryRow | null>(null);
  const { pending, error, done, setError, setDone, run } = useAdminAction();

  // 지금 보이는 줄 중 고른 것만 센다(탭을 바꾸면 안 보이는 선택은 무시)
  const picked = data.rows.filter((r) => selected.has(r.id) && r.stage !== "received");
  const href = (s: Stage | null) => adminHref("/admin/delivery", { season: seasonId, stage: s, q });

  function toggle(id: string, on: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function runBulk() {
    if (!bulk) return;
    const res = await run(() => setStageBulk(picked.map((r) => r.id), bulk), { done: (r) => `${r.updated}명을 '${stageLabel[bulk]}' 단계로 바꿨어요.` });
    if (!res) return;
    setSelected(new Set());
    setBulk(null);
    router.refresh();
  }

  return (
    <>
      <PageHeader title="배송 관리" description={`${seasonNumber}기 · 우편(일반) 발송 · 조회 번호 없음`} />
      {done && <AdminNotice icon="check">{done}</AdminNotice>}
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      <AdminToolbar action="/admin/delivery" hidden={{ season: seasonId, stage }} q={q} placeholder="이름 또는 전화번호 뒷자리" ariaLabel="이름 또는 전화번호 뒷자리 검색">
        <AdminSegment label="배송 단계">
          <AdminSegmentLink href={href(null)} active={!stage}>
            전체 {data.counts.all}
          </AdminSegmentLink>
          {stages.map((s) => (
            <AdminSegmentLink key={s} href={href(s)} active={stage === s}>
              {stageLabel[s]} {data.counts[s]}
            </AdminSegmentLink>
          ))}
        </AdminSegment>
      </AdminToolbar>
      {picked.length > 0 && (
        <div role="region" aria-label="선택 작업" className="flex items-center gap-2.5 rounded-card bg-text-primary px-4 py-2.5">
          <p className="flex-1 text-body-2-bold text-text-on-brand" aria-live="polite">
            {picked.length}명 선택됨
          </p>
          <AdminButton variant="secondary" size="s" onClick={() => setBulk("preparing")}>
            {stageLabel.preparing}으로
          </AdminButton>
          <AdminButton size="s" onClick={() => setBulk("shipped")}>
            {stageLabel.shipped}로
          </AdminButton>
        </div>
      )}
      <AdminTable caption="배송 목록">
        <thead>
          <tr>
            <AdminTh className="w-14" srLabel="선택" />
            <AdminTh className="w-[150px]">이름</AdminTh>
            <AdminTh className="w-[180px]">전화번호</AdminTh>
            <AdminTh className="w-[160px]">배송 단계</AdminTh>
            <AdminTh className="w-[140px]">{stageLabel.shipped}일</AdminTh>
            <AdminTh className="w-[120px]">{stageLabel.received}</AdminTh>
            <AdminTh srLabel="알림" />
            <AdminTh className="w-[130px]" srLabel="단계 고치기" />
          </tr>
        </thead>
        <tbody>
          {data.rows.length === 0 && (
            <AdminEmptyRow cols={8}>{q || stage ? "조건에 맞는 사람이 없어요" : "아직 신청자가 없어요"}</AdminEmptyRow>
          )}
          {data.rows.map((r) => (
            <AdminTr key={r.id} selected={selected.has(r.id) && r.stage !== "received"}>
              <AdminTd>
                <div className="flex">
                  <Checkbox
                    aria-label={`${r.name} 선택`}
                    disabled={r.stage === "received"}
                    checked={selected.has(r.id) && r.stage !== "received"}
                    onChange={(e) => toggle(r.id, e.target.checked)}
                  />
                </div>
              </AdminTd>
              <AdminTd tone="strong">{r.name}</AdminTd>
              <AdminTd>{r.phoneMasked}</AdminTd>
              <AdminTd>
                <AdminBadge tone={r.stage === "received" ? "success" : "neutral"}>{stageLabel[r.stage]}</AdminBadge>
              </AdminTd>
              <AdminTd>{shortDate(r.shippedAt)}</AdminTd>
              <AdminTd>{shortDate(r.receivedAt)}</AdminTd>
              <AdminTd>{r.isLate && <AdminBadge tone="warning">{DELIVERY_LATE_DAYS}일 지남</AdminBadge>}</AdminTd>
              <AdminTd className="text-right">
                <AdminButton variant="secondary" size="s" onClick={() => setFixing(r)} aria-label={`${r.name} 단계 고치기`}>
                  단계 고치기
                </AdminButton>
              </AdminTd>
            </AdminTr>
          ))}
        </tbody>
      </AdminTable>
      <AdminNotice tone="plain">참여자가 &quot;{stageLabel.received}&quot;를 잘못 눌렀다면 [단계 고치기]로 이전 단계로 돌려 주세요.</AdminNotice>

      <AdminDialog open={bulk !== null} onClose={() => setBulk(null)} title={`${picked.length}명의 배송 단계를 바꿀까요?`}>
        <p className="text-body-2-regular text-text-secondary">
          &apos;{bulk ? stageLabel[bulk] : ""}&apos; 단계로 바뀌고, 바뀐 사람에게는 앱 알림이 가요.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <AdminButton variant="secondary" onClick={() => setBulk(null)}>
            취소
          </AdminButton>
          <AdminButton onClick={runBulk} disabled={pending}>
            {picked.length}명 바꾸기
          </AdminButton>
        </div>
      </AdminDialog>

      <StageFixDialog key={fixing?.id ?? "none"} row={fixing} onClose={() => setFixing(null)} onDone={(msg) => { setError(null); setDone(msg); setSelected(new Set()); router.refresh(); }} />
    </>
  );
}

function StageFixDialog({ row, onClose, onDone }: { row: DeliveryRow | null; onClose: () => void; onDone: (msg: string) => void }) {
  // '받았어요'는 참여자만 누르므로 선택지에 없다. 받았어요인 행은 직접 골라야 버튼이 켜진다(한 번 눌러 되돌려지지 않게).
  const [next, setNext] = useState<Stage | "">(!row ? "confirmed" : row.stage === "received" ? "" : row.stage);
  const { pending, error, run } = useAdminAction();

  async function submit() {
    if (!row || !next) return;
    const res = await run(() => setStage(row.id, next), { clearErrorOnOk: false });
    if (!res) return;
    onDone(`${row.name}님을 '${stageLabel[next]}' 단계로 고쳤어요.`);
    onClose();
  }

  return (
    <AdminDialog open={row !== null} onClose={onClose} title="단계 고치기">
      {row && (
        <>
          <AdminField label={row.name} htmlFor="fix-stage" labelWidth="w-[80px]" hint={`지금은 '${stageLabel[row.stage]}'예요. 바뀌면 참여자에게 앱 알림이 가요.`}>
            <AdminSelect id="fix-stage" value={next} onChange={(e) => setNext(e.target.value as Stage)}>
              {next === "" && <option value="">돌릴 단계를 고르세요</option>}
              {stages
                .filter((s) => s !== "received")
                .map((s) => (
                  <option key={s} value={s}>
                    {stageLabel[s]}
                  </option>
                ))}
            </AdminSelect>
          </AdminField>
          {row.stage === "received" ? (
            <p className="mt-3 text-caption-1-regular text-text-tertiary">
              &apos;{stageLabel.received}&apos;는 참여자만 누를 수 있어서 앞 단계로만 돌릴 수 있어요. 참여자 관리 탭에 만들어진 씨앗 식물은 그대로 남아 있어요.
            </p>
          ) : (
            <p className="mt-3 text-caption-1-regular text-text-tertiary">&apos;{stageLabel.received}&apos;는 참여자가 직접 눌러요.</p>
          )}
          {error && (
            <div className="mt-3">
              <AdminNotice tone="danger">{error}</AdminNotice>
            </div>
          )}
          <div className="mt-6 flex justify-end gap-2">
            <AdminButton variant="secondary" onClick={onClose}>
              취소
            </AdminButton>
            <AdminButton onClick={submit} disabled={pending || !next || next === row.stage}>
              단계 바꾸기
            </AdminButton>
          </div>
        </>
      )}
    </AdminDialog>
  );
}
