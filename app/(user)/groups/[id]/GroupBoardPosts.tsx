"use client";
// M-C-02 모임 게시판 글 목록: Card/Group Post 20개씩 무한 스크롤 + 게시물 메뉴. 칩이 바뀌면 쓰는 곳이 key로 새로 시작한다.
import { useCallback, useState } from "react";
import { CardGroupPost } from "@/components/user/CardGroupPost";
import { LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { timeAgo } from "@/components/user/postText";
import { useMorePages } from "@/components/user/useMorePages";
import { groupPostMenu } from "@/lib/domain/groups";
import { getGroupPosts } from "@/lib/server/actions/groups";
import type { GroupPostCard, Page } from "@/types/contracts";
import { GroupPostMenu, type MenuPost } from "./GroupPostMenu";

type Props = { groupId: string; boardId: string | null; initial: Page<GroupPostCard>; isLeader: boolean; closed: boolean };

export function GroupBoardPosts({ groupId, boardId, initial, isLeader, closed }: Props) {
  const [menuPost, setMenuPost] = useState<MenuPost | null>(null);
  const load = useCallback((cursor: string) => getGroupPosts(groupId, boardId, cursor), [groupId, boardId]);
  const { items, setItems, done, status, retry, sentinel } = useMorePages(initial, load);

  return (
    <div className="flex flex-col gap-3 px-gutter-card pb-4">
      {items.length === 0 && done && <p className="py-12 text-center text-label-regular text-text-tertiary">아직 글이 없어요</p>}
      {items.map((p) => (
        <CardGroupPost
          key={p.id}
          href={`/groups/${groupId}/posts/${p.id}`}
          authorNickname={p.author.nickname}
          authorAvatarUrl={p.author.avatarUrl}
          timeLabel={timeAgo(p.createdAt)}
          body={p.body}
          photoUrls={p.photoUrls}
          cheerCount={p.cheerCount}
          commentCount={p.commentCount}
          // 닫힌 모임의 내 글은 메뉴에 남는 것이 없어 ⋯을 두지 않는다
          onMore={groupPostMenu({ isMine: p.isMine, isLeader, closed }).any ? () => setMenuPost({ id: p.id, isMine: p.isMine, authorId: p.author.id }) : undefined}
        />
      ))}
      {!done && (
        <LoadMoreFooter variant="plain" sentinel={sentinel} error={status === "error"} onRetry={retry}>
          불러오는 중
        </LoadMoreFooter>
      )}
      <GroupPostMenu
        groupId={groupId}
        post={menuPost}
        canDelete={isLeader}
        closed={closed}
        onClose={() => setMenuPost(null)}
        onDeleted={(postId) => setItems((prev) => prev.filter((p) => p.id !== postId))}
      />
    </div>
  );
}
