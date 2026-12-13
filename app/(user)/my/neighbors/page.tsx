// M-MY-05 내 이웃 (v1.6 Figma 2482:21216 목록, 2482:21228 빈 상태, 2482:24130 이웃 끊기 확인). 상대의 최근 공개 기록 순 20명씩.
// 하위 화면이라 하단 탭이 없다(03-structure, 결정 2026-11-29: 시안 프레임에는 탭 바가 있지만 문서를 따른다).
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getBookmarkedNeighbors } from "@/lib/server/actions/feed";
import { NeighborList } from "./NeighborList";

export default async function NeighborsPage() {
  const first = await getBookmarkedNeighbors();
  return (
    <div className={pageShell.default}>
      <NavBar title="내 이웃" backHref="/my" />
      <NeighborList initial={first} />
    </div>
  );
}
