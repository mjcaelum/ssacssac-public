// Figma Card/Feed Post (M-FD-01 2066:10065). 사진(식물 이름 왼쪽 아래) + 작성자 줄(프로필·닉네임 → 그 사람 피드, 응원 수).
// 시안의 왼쪽 위 시즌 태그는 뺐다(2026-12-08).
// 다른 사람 피드(M-FD-05 2116:3060)에서는 작성자 줄 없이 사진만.
// variant "my" = Card/My Post (2030:2026): 166×180 사진 + 식물 이름, 나만 보기 글은 오른쪽 위 "나만 보기" 배지(시즌 태그 없음).
import Link from "next/link";
import { IconHeart, IconLock } from "@/components/icons";
import { Avatar } from "@/components/user/Avatar";
import type { PostThumb } from "@/types/contracts";

// 사진 비율과 2열 격자 간격. 격자(FeedGrid)와 스켈레톤(SkeletonFeedGrid)도 쓴다.
export const feedCardAspect = { feed: "aspect-[166/200]", my: "aspect-[166/180]" } as const;
export const feedGridClass = { feed: "grid grid-cols-2 gap-x-[11px] gap-y-[18px]", my: "grid grid-cols-2 gap-x-[11px] gap-y-[11px]" } as const;

/** coach: 첫 미션 코치마크 4의 대상(피드 첫 카드). 누르면 상세에서 응원 버튼 코치마크로 이어진다(data-coach-next) */
export function FeedPostCard({ post, showAuthor = true, variant = "feed", coach = false }: { post: PostThumb; showAuthor?: boolean; variant?: "feed" | "my"; coach?: boolean }) {
  const my = variant === "my";
  return (
    <li className="flex min-w-0 flex-col gap-2">
      <Link
        href={`/posts/${post.id}`}
        {...(coach ? { "data-coach": "cheer", "data-coach-next": "" } : {})}
        className={`relative block ${feedCardAspect[variant]} overflow-hidden rounded-card bg-bg-placeholder`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
        <img src={post.photoUrl} alt={post.bodyPreview || `${post.plantName} 기록`} className="size-full object-cover" />
        {my && post.isPrivate && (
          <span className="absolute top-2.5 right-2.5 flex items-center gap-[3px] rounded-full bg-text-primary lift-py-[3px] pr-2 pl-1.5 text-caption-2-medium text-text-on-brand">
            <IconLock className="size-3" />
            나만 보기
          </span>
        )}
        <span className="absolute bottom-2.5 left-2.5 max-w-[calc(100%-20px)] truncate rounded-xs bg-bg-default px-2 lift-py-[3px] text-caption-2-medium text-text-secondary">
          {post.plantName}
        </span>
      </Link>
      {showAuthor && (
        <div className="flex items-center gap-1.5">
          <Link href={`/users/${post.author.id}`} className="flex min-w-0 flex-1 items-center gap-1.5">
            <Avatar src={post.author.avatarUrl} className="size-5" />
            <span className="truncate text-label-bold text-text-primary">{post.author.nickname}</span>
          </Link>
          {/* 시안보다 크게(2026-12-09): 하트 13→18, 숫자 13→14, 하트와 숫자 사이 6→2. 하트는 1px 내려 숫자와 가운데를 맞춘다(ButtonReaction과 같은 이유) */}
          <span className="flex shrink-0 items-center gap-0.5 text-label-regular text-text-tertiary">
            <IconHeart className="size-[18px] translate-y-px" />
            <span>
              <span className="sr-only">응원 </span>
              {post.cheerCount}
            </span>
          </span>
        </div>
      )}
    </li>
  );
}
