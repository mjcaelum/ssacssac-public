"use client";
// 댓글 목록·입력·삭제(기록 상세 PostView, 모임 글 상세 GroupPostView 공용).
// 보내기: 임시 댓글(sending)을 바로 붙이고 성공하면 서버 댓글로 바꾼다. 실패하면 빼고 입력을 되돌린 뒤 onError. 보내는 중에는 다시 보내지 않는다.
// 삭제: 확인(confirmId) 뒤 바로 빼고, 실패하면 원래 자리에 다시 넣은 뒤 onError.
import { useRef, useState } from "react";
import type { PostComment, Result, UserChip } from "@/types/contracts";

export function useCommentThread<C extends PostComment>(opts: {
  initial: C[];
  viewer: UserChip;
  add: (body: string) => Promise<Result<{ comment: C }>>;
  remove: (id: string) => Promise<Result>;
  onError: (message: string) => void;
}) {
  const [comments, setComments] = useState<(C & { sending?: boolean })[]>(opts.initial);
  const [draft, setDraft] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sending = useRef(false);

  const send = async () => {
    const body = draft.trim();
    if (!body || sending.current) return;
    sending.current = true;
    const tempId = `sending-${Date.now()}`;
    const temp = { id: tempId, author: opts.viewer, body, createdAt: new Date().toISOString(), isMine: true, sending: true } as C & { sending?: boolean };
    setComments((prev) => [...prev, temp]);
    setDraft("");
    const r = await opts.add(body).catch(() => null);
    if (r?.ok) setComments((prev) => prev.map((c) => (c.id === tempId ? r.comment : c)));
    else {
      setComments((prev) => prev.filter((c) => c.id !== tempId));
      setDraft(body);
      opts.onError(r?.message ?? "댓글을 남기지 못했어요");
    }
    sending.current = false;
  };

  const confirmDelete = async () => {
    const id = confirmId;
    setConfirmId(null);
    const index = comments.findIndex((c) => c.id === id);
    if (!id || index < 0) return;
    const removed = comments[index];
    setComments((prev) => prev.filter((c) => c.id !== id));
    const r = await opts.remove(id).catch(() => null);
    if (!r?.ok) {
      setComments((prev) => [...prev.slice(0, index), removed, ...prev.slice(index)]);
      opts.onError(r?.message ?? "댓글을 지우지 못했어요");
    }
  };

  return { comments, setComments, draft, setDraft, send, confirmId, setConfirmId, confirmDelete };
}
