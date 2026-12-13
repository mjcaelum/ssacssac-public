"use client";
// M-C-09 모임 게시글 상세: 피드 기록 상세(PostView)와 같은 구조. 제목은 게시판 이름, 글 카드(작성자 · ⋯ · 글 · 사진 3칸 · 응원 · 댓글 수),
// "댓글 N" 오래된 순, 내 댓글(모임장은 모든 댓글) "삭제", 아래 고정 댓글 입력. 쓸 수 없으면(비멤버·닫힌 모임) 입력칸 대신 안내.
// 응원·댓글은 바로 화면에 반영하고 실패하면 되돌린 뒤 토스트. 글을 지우면 모임 화면으로.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconMore } from "@/components/icons";
import { ButtonReaction } from "@/components/ui/ButtonReaction";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Avatar } from "@/components/user/Avatar";
import { groupPhotoH } from "@/components/user/CardGroupPost";
import { CommentDeleteDialog, CommentInput, CommentSection } from "@/components/user/CommentSection";
import { NavBar } from "@/components/user/NavBar";
import { fixedBottomBarClass } from "@/components/user/pageShell";
import { profileHref, timeAgo } from "@/components/user/postText";
import { useCheerToggle } from "@/components/user/useCheerToggle";
import { useCommentThread } from "@/components/user/useCommentThread";
import { pageShell } from "@/components/user/pageShell";
import { canDeleteInGroup, groupPostMenu } from "@/lib/domain/groups";
import { addGroupComment, deleteGroupComment, toggleGroupCheer } from "@/lib/server/actions/group-posts";
import { ERROR_MESSAGES, type GroupPostDetail } from "@/types/contracts";
import { GroupPostMenu, type MenuPost } from "../../GroupPostMenu";

// 닫힌 모임: 응원·댓글 삭제 입구를 숨기고 아래 줄은 닫힘 안내. 내보낸 사람: 가입 권유 대신 다시 가입할 수 없다는 안내(QA V6 F2·F3)
export function GroupPostView({ post, isLeader, closed, banned }: { post: GroupPostDetail; isLeader: boolean; closed: boolean; banned: boolean }) {
  const router = useRouter();
  const [menu, setMenu] = useState<MenuPost | null>(null);
  const [toast, setToast, clearToast] = useToastState<string>();
  const input = useRef<HTMLInputElement>(null);
  const { cheer, onCheer } = useCheerToggle({ on: post.cheeredByMe, count: post.cheerCount }, () => toggleGroupCheer(post.id), {
    onError: setToast,
    blocked: () => {
      if (post.canComment) return false;
      setToast(banned ? ERROR_MESSAGES.GROUP_BANNED : "모임에 가입하면 응원할 수 있어요");
      return true;
    },
  });
  const thread = useCommentThread({
    initial: post.comments,
    viewer: post.viewer,
    add: (body) => addGroupComment(post.id, body),
    remove: deleteGroupComment,
    onError: setToast,
  });
  const { comments } = thread;

  const photos = post.photoUrls.slice(0, 3);
  return (
    <div className={`${pageShell.default} pb-[calc(var(--comment-bar-h)+env(safe-area-inset-bottom))] [--toast-bottom:calc(var(--comment-bar-h)+var(--toast-gap))]`}>
      <NavBar title={post.boardName ?? "게시글"} backHref={`/groups/${post.groupId}`} />
      <main className="flex flex-col gap-3 px-gutter-card pt-2 pb-5">
        <div className="flex items-center gap-2.5">
          <Link href={profileHref(post.author.id, post.isMine)} aria-label={`${post.author.nickname} 피드`}>
            <Avatar src={post.author.avatarUrl} className="size-9" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <Link href={profileHref(post.author.id, post.isMine)} className="truncate text-body-2-bold text-text-primary">
              {post.author.nickname}
            </Link>
            <p className="text-caption-1-regular text-text-tertiary" suppressHydrationWarning>
              {[timeAgo(post.createdAt), post.edited && "수정됨"].filter(Boolean).join(" · ")}
            </p>
          </div>
          {groupPostMenu({ isMine: post.isMine, isLeader, closed }).any && (
            <button
              type="button"
              aria-label="게시물 메뉴"
              aria-haspopup="dialog"
              onClick={() => setMenu({ id: post.id, isMine: post.isMine, authorId: post.author.id })}
              className="shrink-0 p-1 text-icon-default"
            >
              <IconMore className="size-6" />
            </button>
          )}
        </div>
        <p className="text-body-2-regular break-words whitespace-pre-wrap text-text-primary">{post.body}</p>
        {photos.length > 0 && (
          <div className="flex gap-2">
            {photos.map((src, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진
              <img key={src} src={src} alt={`사진 ${i + 1}`} className={`min-w-0 flex-1 rounded-md bg-bg-subtle object-cover ${groupPhotoH(photos.length)}`} />
            ))}
          </div>
        )}
        <div className="flex items-center gap-4">
          <ButtonReaction kind="cheer" pressed={cheer.on} onClick={onCheer} disabled={closed}>
            {cheer.count}
          </ButtonReaction>
          <ButtonReaction kind="comment" onClick={() => input.current?.focus()}>
            {comments.length}
          </ButtonReaction>
        </div>
      </main>

      <div className="h-2 bg-bg-subtle" />
      <CommentSection comments={comments} canDelete={(c) => canDeleteInGroup({ isMine: c.isMine, isLeader, closed })} onDelete={thread.setConfirmId} />

      <div className={`${fixedBottomBarClass} px-gutter-card pt-(--comment-bar-pad) pb-[max(var(--comment-bar-pad),env(safe-area-inset-bottom))]`}>
        {post.canComment ? (
          <CommentInput className="flex items-center gap-2" inputRef={input} draft={thread.draft} setDraft={thread.setDraft} onSend={thread.send} />
        ) : (
          <p className="flex h-(--comment-input-h) items-center justify-center text-label-regular text-text-tertiary">
            {closed ? "닫힌 모임이에요. 글을 읽을 수만 있어요" : banned ? ERROR_MESSAGES.GROUP_BANNED : "가입하면 댓글을 달 수 있어요"}
          </p>
        )}
      </div>

      <CommentDeleteDialog open={thread.confirmId !== null} onClose={() => thread.setConfirmId(null)} onConfirm={thread.confirmDelete} />
      <GroupPostMenu
        groupId={post.groupId}
        post={menu}
        canDelete={post.canDelete}
        closed={closed}
        onClose={() => setMenu(null)}
        onDeleted={() => router.replace(`/groups/${post.groupId}`)}
      />
      {toast && <Toast message={toast} onClose={clearToast} />}
    </div>
  );
}
