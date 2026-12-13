// M-C-06 게시판 관리 (v1.6 Figma 2527:21368, 메뉴 2527:21467, 이름 바꾸기 2527:21538, 지우기 확인 2527:21617).
// 기본 게시판 전체 · 공지(잠금) / 모임 게시판(직접 만든 것, 최대 4개) + 게시판 추가.
import { redirect } from "next/navigation";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getGroupManage } from "@/lib/server/queries/groups";
import { BoardList } from "./BoardList";

export default async function GroupBoardsPage({ params }: PageProps<"/groups/[id]/manage/boards">) {
  const { id } = await params;
  const { group } = await getGroupManage(id);
  if (group.status === "closed") redirect(`/groups/${id}`);
  return (
    <div className={pageShell.default}>
      <NavBar title="게시판" backHref={`/groups/${id}/manage`} />
      <BoardList id={id} initial={group.boards.filter((b) => b.kind === "custom")} />
    </div>
  );
}
