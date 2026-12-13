"use client";
// M-C-07 신고하기 (Figma 이유 고르기 2482:22850, 완료 토스트 2482:22965). 모임·모임 글·피드 기록이 같이 쓴다.
// target이 있으면 시트가 열린다. 아무것도 고르지 않은 채 열리고, 이유를 골라야 "신고하기"가 켜진다(mj 결정 D20).
// 피드 기록(post) 신고에는 "모임 주제와 맞지 않아요"가 없다(서버 reportSchema도 거절한다). 성공·실패 모두 시트를 닫고 토스트로 알린다.
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { reportTarget } from "@/lib/server/actions/reports";
import type { ReportReason, ReportTargetType } from "@/types/contracts";

const REASONS: [ReportReason, string][] = [
  ["ad", "광고·홍보"],
  ["abuse", "욕설·비방"],
  ["obscene", "음란하거나 불쾌한 내용"],
  ["privacy", "개인정보 노출"],
  ["off_topic", "모임 주제와 맞지 않아요"],
  ["etc", "기타"],
];

type ReportTarget = { type: ReportTargetType; id: string };

export function ReportSheet({ target, onClose }: { target: ReportTarget | null; onClose: () => void }) {
  const [reason, setReason] = useState<ReportReason | null>(null);
  const reasons = target?.type === "post" ? REASONS.filter(([v]) => v !== "off_topic") : REASONS;
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  const submit = async () => {
    if (!target || !reason || pending) return;
    setPending(true);
    const r = await reportTarget(target, reason).catch(() => null);
    setPending(false);
    onClose();
    setReason(null);
    setToast(r?.ok ? "신고를 접수했어요. 운영자가 확인할게요" : (r?.message ?? "신고하지 못했어요. 다시 시도해 주세요"));
  };

  return (
    <>
      <Sheet
        open={target !== null}
        onClose={() => {
          if (pending) return;
          setReason(null);
          onClose();
        }}
        title="신고 이유를 골라 주세요"
      >
        <div role="radiogroup" aria-label="신고 이유">
          {reasons.map(([value, label]) => {
            const on = value === reason;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setReason(value)}
                className={`flex w-full items-center gap-3 px-gutter py-3 text-left text-text-primary ${on ? "text-body-1-medium" : "text-body-1-regular"}`}
              >
                <span className={`size-5 shrink-0 rounded-full ${on ? "border-[6px] border-bg-brand" : "border-2 border-border-strong"}`} />
                {label}
              </button>
            );
          })}
        </div>
        <div className="px-gutter pt-11 pb-10">
          <Button className="w-full" onClick={submit} disabled={!reason || pending}>
            {pending ? "신고하는 중" : "신고하기"}
          </Button>
        </div>
      </Sheet>
      {toast && <Toast message={toast} onClose={clearToast} />}
    </>
  );
}
