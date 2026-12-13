// 피드 상단 바 오른쪽 검색 버튼(→ M-FD-03). 피드 화면(FeedView)과 불러오는 중 화면(loading)이 같이 쓴다.
import Link from "next/link";
import { IconSearch } from "@/components/icons";
import { topBarIconAction } from "@/components/user/TopBarTab";

export function FeedSearchAction() {
  return (
    <Link href="/search" aria-label="검색" className={topBarIconAction}>
      <IconSearch className="size-6" />
    </Link>
  );
}
