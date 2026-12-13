"use client";
// M-FD-05 이웃 버튼(v1.6 2482:20706 전 / 2482:20855 뒤). 먼저 바꾸고(낙관적) 서버가 거절하면 되돌린 뒤 오류 토스트.
// 켜면 "{닉네임} 님을 이웃으로 추가했어요" + 목록 보기. 이웃일 때 누르면 이웃 끊기 확인 팝업(2482:24130) → 확인하면 끊는다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { BookmarkButton } from "@/components/user/BookmarkButton";
import { RETRY_TEXT } from "@/components/user/uiText";
import { setBookmark } from "@/lib/server/actions/feed";

type ToastState = { id: number; message: string; action?: { label: string; onClick: () => void } };
let seq = 0; // 토스트 key: 바뀔 때마다 3초를 다시 센다

export function UserBookmark({ userId, nickname, initial }: { userId: string; nickname: string; initial: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast, close] = useToastState<ToastState>();

  const toggle = async (next: boolean) => {
    setOn(next);
    setToast(next ? { id: ++seq, message: `${nickname} 님을 이웃으로 추가했어요`, action: { label: "목록 보기", onClick: () => router.push("/my/neighbors") } } : null);
    let message = RETRY_TEXT;
    try {
      const r = await setBookmark(userId, next);
      if (r.ok) return;
      message = r.message;
    } catch {}
    setOn(!next);
    setToast({ id: ++seq, message });
  };

  return (
    <>
      <BookmarkButton bookmarked={on} onClick={() => (on ? setConfirm(true) : toggle(true))} />
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        tone="destructive"
        title={`${nickname} 님과 이웃을 끊을까요?`}
        confirm={{
          label: "이웃 끊기",
          onClick: () => {
            setConfirm(false);
            toggle(false);
          },
        }}
      />
      {toast && <Toast key={toast.id} message={toast.message} action={toast.action} onClose={close} />}
    </>
  );
}
