"use client";
// 환경활동 참여하기·신청 공통 흐름(M-C-03, 설계서 10장, 시안 "신청하셨나요?" 팝업 2527:21747).
// 1) 신청 링크를 새 창으로 열고 pending을 sessionStorage에 둔다. 2) 화면이 다시 보이면(visibilitychange) 팝업.
//    돌아오지 않고 다른 화면으로 갔으면 다음에 이 훅을 쓰는 화면(모임 화면, 활동 목록)을 열 때 띄운다.
// 3) "신청했어요" → markActivityApplied, "아직이에요" → 아무것도 남기지 않는다. 이미 신청한 활동은 링크만 연다.
import { useEffect, useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { markActivityApplied } from "@/lib/server/actions/activities";
import { openExternal } from "@/components/user/openExternal";
import type { ActivityCard } from "@/types/contracts";

const KEY = "pendingApply";
type Pending = { activityId: string; groupId: string | null };

function readPending(): Pending | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

export function useActivityApply(onApplied: (card: ActivityCard) => void) {
  const [asking, setAsking] = useState<Pending | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  useEffect(() => {
    const check = () => {
      if (document.visibilityState === "visible") setAsking(readPending());
    };
    check(); // 링크를 연 뒤 돌아오지 않고 다른 화면으로 갔던 경우
    document.addEventListener("visibilitychange", check);
    // 앱(Capacitor)은 웹뷰의 visibilitychange가 안 올 수 있어 resume도 듣는다(PushRegistrar와 같은 방식으로 네이티브만)
    let removeResume: (() => void) | undefined;
    let cancelled = false;
    (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("resume", () => setAsking(readPending()));
      if (cancelled) void handle.remove();
      else removeResume = () => void handle.remove();
    })().catch(() => {});
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", check);
      removeResume?.();
    };
  }, []);

  const apply = async (card: ActivityCard, groupId: string | null) => {
    if (!card.appliedByMe) sessionStorage.setItem(KEY, JSON.stringify({ activityId: card.id, groupId } satisfies Pending));
    // 앱: 웹뷰 안에서 열리지 않게 시스템 브라우저(Custom Tab/SFSafariViewController)로 연다. 닫으면 resume이 온다. 웹: 새 창
    return openExternal(card.applyUrl);
  };

  const answer = async (applied: boolean) => {
    const p = asking;
    sessionStorage.removeItem(KEY);
    if (!applied || !p) return setAsking(null);
    setPending(true);
    const r = await markActivityApplied(p.activityId, p.groupId).catch(() => null);
    setPending(false);
    setAsking(null);
    if (r?.ok) onApplied(r.card);
    else setToast(r?.message ?? "기록하지 못했어요. 다시 시도해 주세요");
  };

  const dialog = (
    <>
      <Dialog
        open={asking !== null}
        onClose={() => !pending && answer(false)}
        title="신청하셨나요?"
        body="서울환경연합 페이지에서 신청을 마쳤다면 알려 주세요. 신청했다고 알려 주면 우리 모임 참여 예정에 함께 보여요."
        cancelLabel="아직이에요"
        pending={pending}
        confirm={{ label: "신청했어요", onClick: () => answer(true) }}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </>
  );
  return { apply, dialog };
}
