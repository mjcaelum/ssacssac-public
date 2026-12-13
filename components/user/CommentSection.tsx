"use client";
// 댓글 섹션·입력·삭제 확인: 기록 상세(M-FD-02)와 모임 글 상세(M-C-09)가 같이 쓴다. 상태는 useCommentThread.
// 입력 줄의 바깥 고정 틀은 화면마다 달라서(PostView는 form 자체가 고정 줄, GroupPostView는 고정 div 안의 form) form 클래스를 화면이 넘긴다.
import type { RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { CommentRow } from "@/components/user/CommentRow";
import { COMMENT_MAX } from "@/lib/domain/constants";
import type { PostComment } from "@/types/contracts";

type Row = PostComment & { sending?: boolean };

export function CommentSection<C extends Row>({ comments, canDelete, onDelete }: { comments: C[]; canDelete: (c: C) => boolean; onDelete: (id: string) => void }) {
  return (
    <section aria-label="댓글" className="flex flex-col gap-[18px] px-gutter-card pt-[18px] pb-4">
      <h2 className="text-title-3 text-text-primary">댓글 {comments.length}</h2>
      {comments.length === 0 && <p className="text-label-regular text-text-tertiary">첫 댓글을 남겨 보세요</p>}
      {comments.map((c) => (
        <CommentRow key={c.id} comment={c} canDelete={canDelete(c) && !c.sending} onDelete={() => onDelete(c.id)} />
      ))}
    </section>
  );
}

export function CommentInput({
  className,
  inputRef,
  draft,
  setDraft,
  onSend,
}: {
  className: string;
  inputRef: RefObject<HTMLInputElement | null>;
  draft: string;
  setDraft: (v: string) => void;
  onSend: () => void;
}) {
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        onSend();
      }}
    >
      <input
        ref={inputRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        maxLength={COMMENT_MAX}
        placeholder="따뜻한 응원 댓글을 남겨 주세요"
        aria-label="댓글"
        enterKeyHint="send"
        className="h-(--comment-input-h) min-w-0 flex-1 rounded-full bg-bg-subtle px-4 text-body-1-regular text-text-primary caret-bg-brand outline-none placeholder:text-text-disabled"
      />
      <Button type="submit" size="s" className="w-[60px] px-0" disabled={!draft.trim()}>
        등록
      </Button>
    </form>
  );
}

export function CommentDeleteDialog({ open, onClose, onConfirm }: { open: boolean; onClose: () => void; onConfirm: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="댓글을 삭제할까요?"
      body="삭제하면 되돌릴 수 없어요."
      tone="destructive"
      confirm={{ label: "삭제", onClick: onConfirm }}
    />
  );
}
