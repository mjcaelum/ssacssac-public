"use client";
// M-C-02 게시물 메뉴(⋯, Figma 다른 사람 글 2482:22752). post가 있으면 시트가 열린다. 모임 화면과 게시글 상세가 같이 쓴다.
// 다른 사람 글: 작성자 프로필 보기 / 신고하기(→ M-C-07) (+ 모임장이면 삭제). 내 글: 수정 / 삭제 (설계서 9장 Claude 결정, 시안 없음).
// 삭제는 확인 팝업 뒤 deleteGroupPost(본인·모임장). 닫힌 모임(closed)은 읽기 전용이라 수정·삭제를 숨긴다(QA V6 F2).
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { Sheet } from "@/components/ui/Sheet";
import { sheetActionRowClass } from "@/components/ui/SheetOptionRow";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { ReportSheet } from "@/components/user/ReportSheet";
import { groupPostMenu } from "@/lib/domain/groups";
import { deleteGroupPost } from "@/lib/server/actions/group-posts";

const row = `${sheetActionRowClass} disabled:opacity-50`;

export type MenuPost = { id: string; isMine: boolean; authorId: string };

type Props = { groupId: string; post: MenuPost | null; canDelete: boolean; closed: boolean; onClose: () => void; onDeleted: (postId: string) => void };

export function GroupPostMenu({ groupId, post, canDelete, closed, onClose, onDeleted }: Props) {
  const router = useRouter();
  // 시트가 닫힐 때 오는 close 이벤트가 방금 연 팝업·신고 시트를 닫지 않게 무엇이 열렸는지 따로 둔다
  const [open, setOpen] = useState<"delete" | "report" | null>(null);
  const [target, setTarget] = useState<MenuPost | null>(null);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  const next = (which: "delete" | "report") => {
    setTarget(post);
    onClose();
    setOpen(which);
  };

  const remove = async () => {
    if (!target) return;
    setPending(true);
    const r = await deleteGroupPost(target.id).catch(() => null);
    setPending(false);
    setOpen(null);
    if (!r?.ok) return setToast(r?.message ?? "삭제하지 못했어요. 다시 시도해 주세요");
    setToast("글을 삭제했어요");
    onDeleted(target.id);
  };

  // post가 없을 때(시트 닫힘)도 예전처럼 남의 글 항목을 그려 둔다: 닫히는 동안 DOM이 바뀌지 않게. canDelete는 isLeader 자리(메뉴 안에서 isMine을 다시 본다)
  const m = groupPostMenu({ isMine: !!post?.isMine, isLeader: canDelete, closed });

  return (
    <>
      <Sheet open={post !== null} onClose={onClose} title="게시물">
        <div className="pb-4">
          {m.edit && post && (
            <button type="button" className={`${row} text-text-primary`} onClick={() => router.push(`/groups/${groupId}/write?edit=${post.id}`)}>
              수정
            </button>
          )}
          {m.profile && (
            <button type="button" className={`${row} text-text-primary`} onClick={() => post && router.push(`/users/${post.authorId}`)}>
              작성자 프로필 보기
            </button>
          )}
          {m.report && (
            <button type="button" className={`${row} text-text-danger`} onClick={() => next("report")}>
              신고하기
            </button>
          )}
          {m.delete && (
            <button type="button" className={`${row} text-text-danger`} onClick={() => next("delete")}>
              삭제
            </button>
          )}
        </div>
      </Sheet>
      <Dialog
        open={open === "delete"}
        onClose={() => setOpen((s) => (s === "delete" ? null : s))}
        title="이 글을 삭제할까요?"
        body="삭제하면 되돌릴 수 없어요."
        tone="destructive"
        pending={pending}
        confirm={{ label: pending ? "삭제하는 중" : "삭제", onClick: remove }}
      />
      <ReportSheet target={open === "report" && target ? { type: "group_post", id: target.id } : null} onClose={() => setOpen(null)} />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </>
  );
}
