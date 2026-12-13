"use client";
// M-MY-05 목록: 이웃 줄(List/Neighbor v2) 무한 스크롤(20명씩, 끝 문구 없음). "이웃 끊기" → 확인 팝업 → 줄을 빼고 setBookmark(false).
// 서버가 거절하면 줄을 원래 자리에 되돌리고 오류 토스트.
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { EmptyState } from "@/components/user/EmptyState";
import { LoadingMore, LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { NeighborRow } from "@/components/user/NeighborRow";
import { RETRY_TEXT } from "@/components/user/uiText";
import { useMorePages } from "@/components/user/useMorePages";
import { getBookmarkedNeighbors, setBookmark } from "@/lib/server/actions/feed";
import type { NeighborItem, Page } from "@/types/contracts";

type ToastState = { id: number; message: string };
let seq = 0; // 토스트 key: 바뀔 때마다 3초를 다시 센다
const FAIL = RETRY_TEXT;

export function NeighborList({ initial }: { initial: Page<NeighborItem> }) {
  const { items, setItems, done, status, setStatus, sentinel } = useMorePages(initial, getBookmarkedNeighbors);
  const [toast, setToast, close] = useToastState<ToastState>();
  const [confirm, setConfirm] = useState<{ n: NeighborItem; at: number } | null>(null);

  const put = (n: NeighborItem, at: number) =>
    setItems((prev) => (prev.some((p) => p.id === n.id) ? prev : [...prev.slice(0, at), n, ...prev.slice(at)]));
  const drop = (id: string) => setItems((prev) => prev.filter((p) => p.id !== id));

  // 성공하면 true. 실패하면 오류 토스트
  const send = async (id: string, on: boolean) => {
    let message = FAIL;
    try {
      const r = await setBookmark(id, on);
      if (r.ok) return true;
      message = r.message;
    } catch {}
    setToast({ id: ++seq, message });
    return false;
  };

  const unfriend = async (n: NeighborItem, at: number) => {
    drop(n.id);
    if (!(await send(n.id, false))) put(n, at);
  };

  const dialog = (
    <Dialog
      open={confirm !== null}
      onClose={() => setConfirm(null)}
      tone="destructive"
      title={confirm ? `${confirm.n.nickname} 님과 이웃을 끊을까요?` : ""}
      confirm={{
        label: "이웃 끊기",
        onClick: () => {
          if (confirm) unfriend(confirm.n, confirm.at);
          setConfirm(null);
        },
      }}
    />
  );

  if (items.length === 0 && done) {
    return (
      <div className="pt-[187px] pb-24">
        <EmptyState
          title="아직 이웃이 없어요"
          body={<>피드에서 마음에 드는 사람의 프로필을 열고<br />이웃 추가를 눌러 보세요.</>}
        >
          <Link href="/feed" className={`inline-flex w-40 ${buttonClass("primary", "m")}`}>
            피드 둘러보기
          </Link>
        </EmptyState>
        {toast && <Toast key={toast.id} message={toast.message} onClose={close} />}
      </div>
    );
  }

  return (
    <div className="pb-24">
      <ul>
        {items.map((n, i) => (
          <NeighborRow key={n.id} neighbor={n} onAction={() => setConfirm({ n, at: i })} />
        ))}
      </ul>
      {!done && (
        <LoadMoreFooter variant="underline" sentinel={sentinel} error={status === "error"} onRetry={() => setStatus("idle")}>
          <LoadingMore />
        </LoadMoreFooter>
      )}
      {dialog}
      {toast && <Toast key={toast.id} message={toast.message} onClose={close} />}
    </div>
  );
}
