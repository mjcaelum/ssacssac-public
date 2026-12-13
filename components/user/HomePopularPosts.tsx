// 홈 다른 싹싹이 구경하기 (피드백 반영 2733:43013, 예전 "다른 싹싹이 구경하기"·인기 게시물). 최근 7일 응원 많은 공개 기록 10개, 가로로 넘김.
// 칸: 첫 사진, 프로필·닉네임(→ 그 사람 피드), 글 앞부분 한 줄(v1.6 시안에서 식물 이름·응원 줄은 빠짐). 없으면 섹션을 숨긴다.
import Link from "next/link";
import { IconChevronRight } from "@/components/icons";
import { Avatar } from "@/components/user/Avatar";
import { moreLinkClass } from "@/components/user/moreLink";
import type { PostThumb } from "@/types/contracts";

export function HomePopularPosts({ posts }: { posts: PostThumb[] }) {
  if (posts.length === 0) return null;
  return (
    <section aria-label="다른 싹싹이 구경하기" className="flex flex-col gap-4 rounded-card bg-bg-default py-5 pl-5">
      <div className="flex items-center gap-2 pr-5">
        <h2 className="flex-1 text-title-1-mj text-text-primary">다른 싹싹이 구경하기</h2>
        <Link href="/feed?filter=popular" className={moreLinkClass}>
          전체 보기
          <IconChevronRight className="size-3.5" />
        </Link>
      </div>
      <ul className="flex snap-x gap-2.5 overflow-x-auto pr-5 [scrollbar-width:none]">
        {posts.map((post) => (
          <li key={post.id} className="relative flex w-[140px] shrink-0 snap-start flex-col gap-2">{/* relative: sr-only(absolute)가 가로 스크롤 밖으로 새어 문서 폭을 늘리지 않게 */}
            <Link href={`/posts/${post.id}`} className="block size-[140px] overflow-hidden rounded-card bg-bg-placeholder">
              {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
              <img src={post.photoUrl} alt={`${post.plantName} 기록`} className="size-full object-cover" />
            </Link>
            <Link href={`/users/${post.author.id}`} className="flex min-w-0 items-center gap-1.5">
              <Avatar src={post.author.avatarUrl} className="size-5" />
              <span className="truncate text-label-bold text-text-primary">{post.author.nickname}</span>
            </Link>
            {post.bodyPreview && (
              <Link href={`/posts/${post.id}`} tabIndex={-1} className="block truncate text-label-regular text-text-primary">
                {post.bodyPreview}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
