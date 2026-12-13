"use client";
// M-MY-04 기록 메뉴 (v1.6 Figma 시트 2482:21010, 삭제 확인 2482:21108). 내 기록의 ⋯ → 기록 수정 / 나만 보기로(공개로) 바꾸기 / 삭제(빨강).
// 삭제는 되돌릴 수 없어 확인 팝업을 거치고, 처리 중에는 버튼을 막는다. 성공하면 MY로.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconMore } from "@/components/icons";
import { Dialog } from "@/components/ui/Dialog";
import { Sheet } from "@/components/ui/Sheet";
import { sheetActionRowClass } from "@/components/ui/SheetOptionRow";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { ReportSheet } from "@/components/user/ReportSheet";
import { deletePost, setPostVisibility } from "@/lib/server/actions/posts";

const row = `${sheetActionRowClass} disabled:opacity-50`;

export function PostMenu({ postId, isPrivate }: { postId: string; isPrivate: boolean }) {
  const router = useRouter();
  // 시트가 닫힐 때 오는 close 이벤트가 방금 연 삭제 팝업을 닫지 않게, 자기 것이 열려 있을 때만 닫는다
  const [open, setOpen] = useState<"menu" | "delete" | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  const toggleVisibility = async () => {
    setPending(true);
    const r = await setPostVisibility(postId, !isPrivate).catch(() => null);
    setPending(false);
    setOpen(null);
    if (!r?.ok) return setToast(r?.message ?? "바꾸지 못했어요. 다시 시도해 주세요");
    setToast(isPrivate ? "공개로 바꿨어요" : "나만 보기로 바꿨어요");
    router.refresh();
  };

  const remove = async () => {
    setPending(true);
    const r = await deletePost(postId).catch(() => null);
    if (r?.ok) return router.replace("/my");
    setPending(false);
    setOpen(null);
    setToast(r?.message ?? "삭제하지 못했어요. 다시 시도해 주세요");
  };

  return (
    <>
      <button type="button" aria-label="기록 메뉴" aria-haspopup="dialog" onClick={() => setOpen("menu")} className="shrink-0 p-1 text-icon-default">
        <IconMore className="size-6" />
      </button>
      <Sheet open={open === "menu"} onClose={() => setOpen((s) => (s === "menu" ? null : s))} title="내 기록">
        <div className="pb-4">
          <button type="button" className={`${row} text-text-primary`} disabled={pending} onClick={() => router.push(`/posts/${postId}/edit`)}>
            기록 수정
          </button>
          <button type="button" className={`${row} text-text-primary`} disabled={pending} onClick={toggleVisibility}>
            {isPrivate ? "공개로 바꾸기" : "나만 보기로 바꾸기"}
          </button>
          <button type="button" className={`${row} text-text-danger`} disabled={pending} onClick={() => setOpen("delete")}>
            삭제
          </button>
        </div>
      </Sheet>
      <Dialog
        open={open === "delete"}
        onClose={() => setOpen((s) => (s === "delete" ? null : s))}
        title="이 기록을 삭제할까요?"
        body="삭제하면 되돌릴 수 없어요."
        tone="destructive"
        pending={pending}
        confirm={{ label: pending ? "삭제하는 중" : "삭제", onClick: remove }}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </>
  );
}

// 다른 사람 기록의 ⋯ (v1.6 Figma 2482:24062): 시트 "기록" → 작성자 프로필 보기 / 신고하기(빨강) → 신고 시트(M-C-07).
export function OtherPostMenu({ postId, authorId }: { postId: string; authorId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  return (
    <>
      <button type="button" aria-label="기록 메뉴" aria-haspopup="dialog" onClick={() => setOpen(true)} className="shrink-0 p-1 text-icon-default">
        <IconMore className="size-6" />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title="기록">
        <div className="pb-4">
          <button type="button" className={`${row} text-text-primary`} onClick={() => router.push(`/users/${authorId}`)}>
            작성자 프로필 보기
          </button>
          <button
            type="button"
            className={`${row} text-text-danger`}
            onClick={() => {
              setOpen(false);
              setReporting(true);
            }}
          >
            신고하기
          </button>
        </div>
      </Sheet>
      <ReportSheet target={reporting ? { type: "post", id: postId } : null} onClose={() => setReporting(false)} />
    </>
  );
}
