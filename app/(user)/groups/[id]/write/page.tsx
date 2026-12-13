// M-C-04 소모임 글쓰기 (Figma 2482:22122). /groups/[id]/write?board={boardId|notice}&edit={postId}
// 닫힌 모임이거나 멤버가 아니면 모임 화면으로 보낸다(QA V6 run F4. 비멤버는 getGroupComposeInit도 보낸다). board=notice(모임 만들기 완료 "첫 공지 쓰기")는 공지 게시판을 고른다.
import { redirect } from "next/navigation";
import { getGroup, getGroupComposeInit } from "@/lib/server/queries/groups";
import { GroupComposeForm } from "./GroupComposeForm";

export default async function GroupWritePage({ params, searchParams }: PageProps<"/groups/[id]/write">) {
  const { id } = await params;
  const { board, edit } = await searchParams;
  const boardParam = typeof board === "string" ? board : undefined;
  const editId = typeof edit === "string" ? edit : undefined;
  const group = await getGroup(id);
  if (group.status === "closed" || !group.me.role) redirect(`/groups/${id}`);
  const init = await getGroupComposeInit(id, editId, boardParam === "notice" ? undefined : boardParam);
  const notice = boardParam === "notice" && !editId ? init.boards.find((b) => b.kind === "notice") : undefined;
  return <GroupComposeForm groupId={id} editId={editId ?? null} {...init} selectedBoardId={notice?.id ?? init.selectedBoardId} />;
}
