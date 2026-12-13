// 댓글 한 줄: 기록 상세(M-FD-02)와 모임 글 상세(M-C-09)가 같이 쓴다. 삭제 단추를 보일지는 화면이 정해 넘긴다.
import Link from "next/link";
import { Avatar } from "@/components/user/Avatar";
import { profileHref, timeAgo } from "@/components/user/postText";
import type { PostComment } from "@/types/contracts";

export function CommentRow({ comment: c, canDelete, onDelete }: { comment: PostComment & { sending?: boolean }; canDelete: boolean; onDelete: () => void }) {
  const href = profileHref(c.author.id, c.isMine);
  return (
    <div className={`flex items-start gap-2.5 ${c.sending ? "opacity-60" : ""}`}>
      <Link href={href} aria-label={`${c.author.nickname} 피드`}>
        <Avatar src={c.author.avatarUrl} className="size-8" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="flex items-center gap-1.5">
          <Link href={href} className="truncate text-label-bold text-text-primary">
            {c.author.nickname}
          </Link>
          <span className="shrink-0 text-caption-1-regular text-text-tertiary" suppressHydrationWarning>
            {c.sending ? "보내는 중" : timeAgo(c.createdAt)}
          </span>
        </p>
        <p className="text-body-2-regular break-words whitespace-pre-wrap text-text-primary">{c.body}</p>
      </div>
      {canDelete && (
        <button type="button" onClick={onDelete} className="shrink-0 text-caption-1-medium text-text-danger">
          삭제
        </button>
      )}
    </div>
  );
}
