"use client";
// A-CT-01 이번 주 돌봄의 오른쪽 문구 수정·미리보기. 저장이 실패해도 입력은 그대로 둔다(제어 입력 + onSubmit).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { IconChevronRight } from "@/components/icons";
import { CARE_TEXT_MAX, WRITE_HINT_MAX } from "@/lib/domain/constants";
import type { SeasonWeekRow } from "@/types/contracts";
import { ActionNotices } from "./ActionNotices";
import { ADMIN_CARD_CLASS } from "./AdminCard";
import { AdminCount, AdminTextarea } from "./AdminInput";
import { saveCareWeek } from "./api";
import { SAVED, useAdminAction } from "./useAdminAction";

/** formId: 머리글의 저장 단추가 이 폼을 가리키는 id */
export function CareForm({ formId, seasonId, row }: { formId: string; seasonId: string; row: SeasonWeekRow }) {
  const router = useRouter();
  const [careText, setCareText] = useState(row.careText ?? "");
  const [writeHint, setWriteHint] = useState(row.writeHint ?? "");
  const { pending, error, done, run } = useAdminAction();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return; // 저장 단추가 머리글에 있어 disabled 대신 여기서 막는다
    const res = await run(() => saveCareWeek(seasonId, row.week, { careText, writeHint }), { start: "done", done: SAVED });
    if (!res) return;
    router.refresh();
  }

  return (
    <form id={formId} onSubmit={onSubmit} className="flex w-[400px] shrink-0 flex-col gap-4">
      <ActionNotices error={error} done={done} />
      <section className={ADMIN_CARD_CLASS}>
        <h2 className="text-title-3 text-text-primary">
          <label htmlFor="care-text">{row.week}주차 배너 문구</label>
        </h2>
        <AdminTextarea id="care-text" name="careText" maxLength={CARE_TEXT_MAX} value={careText} onChange={(e) => setCareText(e.target.value)} placeholder="예: 본잎이 났는지 관찰하고 기록을 남겨 보세요" />
        <p className="text-right text-caption-1-regular text-text-tertiary">
          <AdminCount n={careText.length} max={CARE_TEXT_MAX} />
        </p>
      </section>
      <section className={ADMIN_CARD_CLASS}>
        <h2 className="text-title-3 text-text-primary">
          <label htmlFor="write-hint">{row.week}주차 글쓰기 안내 (선택)</label>
        </h2>
        <AdminTextarea id="write-hint" name="writeHint" maxLength={WRITE_HINT_MAX} value={writeHint} onChange={(e) => setWriteHint(e.target.value)} placeholder="예: 본잎이 몇 장 났나요? 오늘 모습을 남겨 주세요" />
        <p className="text-right text-caption-1-regular text-text-tertiary">
          배너를 눌러 연 새 기록의 입력칸에 보여요. 비우면 기본 안내가 나와요. <AdminCount n={writeHint.length} max={WRITE_HINT_MAX} />
        </p>
      </section>
      <section className={ADMIN_CARD_CLASS}>
        <p className="text-label-medium text-text-tertiary">참여자 화면 미리보기</p>
        <div className="flex items-center gap-3 rounded-card bg-bg-brand-weak p-4">
          {/* eslint-disable-next-line @next/next/no-img-element -- 정적 3D 아이콘 */}
          <img src="/assets/icon3d/lightbulb.png" alt="" width={36} height={36} className="size-9 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <span className="rounded-xs bg-bg-brand px-2 py-[3px] text-caption-2-medium text-text-on-brand">{row.week}주차</span>
              <span className="text-caption-1-medium text-text-brand">돌봄 미션</span>
            </div>
            <p className="break-keep text-body-2-medium text-text-primary">{careText || "배너 문구를 입력해 주세요"}</p>
          </div>
          <IconChevronRight className="size-[18px] shrink-0 text-icon-subtle" aria-hidden />
        </div>
      </section>
    </form>
  );
}
