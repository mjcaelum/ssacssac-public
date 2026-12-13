// MY "내 이웃 N명 ›" 줄 (v1.6 M-MY-01 2482:21296, 예전 MY/Bookmark Entry) → M-MY-05 /my/neighbors. 0명이면 숫자를 숨긴다.
import Link from "next/link";
import { IconChevronRight, IconHeart } from "@/components/icons";

export function MyBookmarkEntry({ count }: { count: number }) {
  return (
    <Link href="/my/neighbors" className="flex h-[52px] items-center gap-2.5 rounded-card bg-bg-subtle pr-3 pl-4">
      <IconHeart className="size-5 text-icon-default" />
      <span className="flex-1 text-body-2-medium text-text-primary">내 이웃</span>
      {count > 0 && <span className="text-body-2-regular text-text-tertiary">{count}명</span>}
      <IconChevronRight className="size-[18px] text-icon-default" />
    </Link>
  );
}
