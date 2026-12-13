"use client";
// M-FD-02 게시물 상세: 작성자(→ 그 사람 피드), 사진 가로 넘김(n/N, 점), 글, 응원·댓글 수, 댓글 목록, 아래 고정 댓글 입력.
// 응원·댓글 추가·삭제는 바로 화면에 반영하고, 실패하면 되돌린 뒤 토스트. 처리 중에는 같은 동작을 다시 보내지 않는다.
// 내 글이면 ⋯ → 기록 메뉴(M-MY-04), 다른 사람 글이면 ⋯ → 작성자 프로필 보기 / 신고하기(v1.6 2482:24062). 공유·대댓글은 만들지 않는다.
// 상단 정보(시안 2172:21140, 2026-11-23): 닉네임 옆에 "N주차" 태그(Tag Solid), 아래 줄은 식물 · 시즌N · 시각.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconLock } from "@/components/icons";
import { ButtonReaction } from "@/components/ui/ButtonReaction";
import { IndicatorDots } from "@/components/ui/IndicatorDots";
import { Tag } from "@/components/ui/Tag";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Avatar } from "@/components/user/Avatar";
import { CommentDeleteDialog, CommentInput, CommentSection } from "@/components/user/CommentSection";
import { notifyMissionDone } from "@/components/user/firstMission";
import { NavBar } from "@/components/user/NavBar";
import { OtherPostMenu, PostMenu } from "@/components/user/PostMenu";
import { profileHref, seasonTag, timeAgo } from "@/components/user/postText";
import { useCheerToggle } from "@/components/user/useCheerToggle";
import { useCommentThread } from "@/components/user/useCommentThread";
import { pageShell } from "@/components/user/pageShell";
import { addComment, deleteComment, toggleCheer } from "@/lib/server/actions/posts";
import type { PostDetail, SuggestAddPlant } from "@/types/contracts";

type Toasted = { message: string; action?: { label: string; onClick: () => void } };

export function PostView({ post, suggest }: { post: PostDetail; suggest: SuggestAddPlant | null }) {
  const router = useRouter();
  const [toast, setToast, clearToast] = useToastState<Toasted>(() => {
    if (!suggest) return null;
    const q = new URLSearchParams({ name: suggest.name, ...(suggest.speciesId ? { species: suggest.speciesId } : {}) });
    return { message: "내 식물로 추가할까요?", action: { label: "추가하기", onClick: () => router.push(`/plants/new?${q}`) } };
  });
  const fail = (message: string) => setToast({ message });
  const { cheer, setCheer, onCheer } = useCheerToggle({ on: post.cheeredByMe, count: post.cheerCount }, () => toggleCheer(post.id), {
    onError: fail,
    onDone: (r) => notifyMissionDone(r.missionDone),
  });
  const thread = useCommentThread({
    initial: post.comments,
    viewer: post.viewer,
    add: (body) => addComment(post.id, body),
    remove: deleteComment,
    onError: fail,
  });
  const { comments, setComments } = thread;
  // 30초 라우터 캐시와 상관없이 들어올 때마다 서버에서 새로 읽고(mj 요청 2026-11-30), 새 값이 오면 응원·댓글을 맞춘다
  useEffect(() => router.refresh(), [router]);
  const [synced, setSynced] = useState(post);
  if (synced !== post) {
    setSynced(post);
    setCheer({ on: post.cheeredByMe, count: post.cheerCount });
    setComments(post.comments);
  }
  const input = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState(0);

  useEffect(() => {
    if (suggest) window.history.replaceState(null, "", `/posts/${post.id}`); // 새로 고침 때 토스트가 다시 뜨지 않게
  }, [suggest, post.id]);

  const authorHref = profileHref(post.author.id, post.isMine);
  const meta = [post.plantName, post.seedTag && seasonTag(post.seedTag.seasonNumber), timeAgo(post.createdAt), post.edited && "수정됨"].filter(Boolean);
  const many = post.photoUrls.length > 1;

  return (
    <div className={`${pageShell.default} pb-[calc(var(--comment-bar-h)+env(safe-area-inset-bottom))] [--toast-bottom:calc(var(--comment-bar-h)+var(--toast-gap))]`}>
      <NavBar title="기록" />
      <main className="flex flex-col gap-3.5 pt-1 pb-4">
        {/* 운영자가 숨긴 내 기록: 나에게만 보이고 피드·검색에서는 빠진다(02-contracts M-FD-02, Claude 결정 문구) */}
        {post.hidden && (
          <p role="status" className="mx-gutter-card rounded-md bg-bg-subtle px-3.5 py-2.5 text-caption-1-medium text-text-secondary">
            운영자가 숨긴 기록이에요. 다른 사람에게는 보이지 않아요.
          </p>
        )}
        <div className="flex items-center gap-2.5 px-gutter-card">
          <Link href={authorHref} aria-label={`${post.author.nickname} 피드`}>
            <Avatar src={post.author.avatarUrl} className="size-10" />
          </Link>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <Link href={authorHref} className="truncate text-body-1-bold text-text-primary">
                {post.author.nickname}
              </Link>
              {post.seedTag?.week ? <Tag tone="solid">{post.seedTag.week}주차</Tag> : null}
            </div>
            <p className="flex items-center gap-1 text-caption-1-regular text-text-tertiary" suppressHydrationWarning>
              {post.isPrivate && (
                <>
                  <IconLock className="size-3.5" />
                  나만 보기 ·
                </>
              )}
              <span className="truncate">{meta.join(" · ")}</span>
            </p>
          </div>
          {post.isMine ? <PostMenu postId={post.id} isPrivate={post.isPrivate} /> : <OtherPostMenu postId={post.id} authorId={post.author.id} />}
        </div>

        <div className="relative">
          <div
            className="flex aspect-square snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
            onScroll={(e) => setPhoto(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
          >
            {post.photoUrls.map((url, i) => (
              // eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진
              <img key={url} src={url} alt={`사진 ${i + 1}`} className="size-full shrink-0 snap-center bg-bg-placeholder object-cover" />
            ))}
          </div>
          {many && (
            <span className="absolute top-3 right-3 rounded-full bg-text-primary px-2 lift-py-[3px] text-caption-2-medium text-text-on-brand">
              {photo + 1}/{post.photoUrls.length}
            </span>
          )}
        </div>

        <div className="flex flex-col gap-3.5 px-gutter-card">
          {many && <IndicatorDots count={post.photoUrls.length} index={photo} className="gap-1 pt-1" />}
          {post.body && <p className="text-body-1-regular break-words whitespace-pre-wrap text-text-primary">{post.body}</p>}
          <div className="flex items-center gap-4">
            <ButtonReaction kind="cheer" pressed={cheer.on} onClick={onCheer} data-coach="cheer">
              응원 {cheer.count}
            </ButtonReaction>
            <ButtonReaction kind="comment" onClick={() => input.current?.focus()}>
              댓글 {comments.length}
            </ButtonReaction>
          </div>
        </div>
      </main>

      <div className="h-2 bg-bg-subtle" />
      <CommentSection comments={comments} canDelete={(c) => c.isMine} onDelete={thread.setConfirmId} />

      <CommentInput
        className="fixed inset-x-0 bottom-0 z-(--z-bottom-bar) mx-auto flex max-w-app items-center gap-2 border-t border-border-default bg-bg-default px-gutter-card pt-(--comment-bar-pad) pb-[max(var(--comment-bar-pad),env(safe-area-inset-bottom))]"
        inputRef={input}
        draft={thread.draft}
        setDraft={thread.setDraft}
        onSend={thread.send}
      />

      <CommentDeleteDialog open={thread.confirmId !== null} onClose={() => thread.setConfirmId(null)} onConfirm={thread.confirmDelete} />
      {toast && <Toast message={toast.message} action={toast.action} onClose={clearToast} />}
    </div>
  );
}
