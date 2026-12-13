// Figma Card/Group Post (2482:33476): 소모임 게시판 글 한 장(M-C-02). 작성자(Avatar 36 + 닉네임 + 시각) · ⋯ · 글 · 사진(2장 150, 3장 이상 104) · 응원·댓글 수.
// 카드 전체가 게시글 상세 링크, ⋯은 게시물 메뉴(onMore). 사진은 3칸까지.
import Link from "next/link";
import { IconComment, IconHeart, IconMore } from "@/components/icons";
import { Avatar } from "@/components/user/Avatar";

type Props = {
  href: string;
  authorNickname: string;
  authorAvatarUrl: string | null;
  timeLabel: string; // "1시간 전"
  body: string;
  photoUrls: string[];
  cheerCount: number;
  commentCount: number;
  onMore?: () => void;
};

// 사진 줄 높이: 3장 이상 104, 그보다 적으면 150. 게시글 상세(GroupPostView)와 스켈레톤도 쓴다.
export const groupPhotoH = (count: number) => (count >= 3 ? "h-[104px]" : "h-[150px]");

export function CardGroupPost({ href, authorNickname, authorAvatarUrl, timeLabel, body, photoUrls, cheerCount, commentCount, onMore }: Props) {
  const photos = photoUrls.slice(0, 3);
  return (
    <article className="relative flex flex-col gap-3 rounded-card bg-bg-default p-4">
      <div className="flex items-center gap-2.5">
        <Avatar src={authorAvatarUrl} className="size-9" />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="truncate text-body-2-bold text-text-primary">{authorNickname}</p>
          <p className="text-caption-1-regular text-text-tertiary">{timeLabel}</p>
        </div>
        {onMore && (
          <button type="button" aria-label="게시물 메뉴" onClick={onMore} className="relative z-10 text-icon-default">
            <IconMore className="size-6" />
          </button>
        )}
      </div>
      {/* 카드 전체를 누르는 자리: 링크의 ::after가 카드를 덮고, ⋯ 버튼만 z-10으로 위에 둔다 */}
      <Link href={href} className="text-body-2-regular break-words whitespace-pre-line text-text-primary after:absolute after:inset-0">
        {body}
      </Link>
      {photos.length > 0 && (
        <div className="flex gap-2">
          {photos.map((src) => (
            // eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진
            <img key={src} src={src} alt="" className={`min-w-0 flex-1 rounded-md bg-bg-subtle object-cover ${groupPhotoH(photos.length)}`} />
          ))}
        </div>
      )}
      <div className="flex items-center gap-3 text-label-medium text-text-secondary">
        <span className="flex items-center gap-1">
          <IconHeart className="size-5" />
          <span className="sr-only">응원</span>
          {cheerCount}
        </span>
        <span className="flex items-center gap-1">
          <IconComment className="size-5" />
          <span className="sr-only">댓글</span>
          {commentCount}
        </span>
      </div>
    </article>
  );
}
