// Figma List/Neighbor v2 (2428:11707, 화면 2482:24134): 내 이웃 한 줄(M-MY-05). 줄 → 그 사람 피드, 오른쪽 회색 글자 버튼 → onAction.
// 아래 줄: "시즌 N · 최근 기록 {시각}" / "아직 올린 기록이 없어요"(02-contracts M-MY-05). 끊기 확인 팝업은 쓰는 곳이 띄운다.
import Link from "next/link";
import { Avatar } from "@/components/user/Avatar";
import { seasonName, timeAgo } from "@/components/user/postText";
import type { NeighborItem } from "@/types/contracts";

function neighborSub(n: NeighborItem, now?: Date) {
  const season = n.participatingSeason ? `${seasonName(n.participatingSeason)} · ` : "";
  return season + (n.lastPostAt ? `최근 기록 ${timeAgo(n.lastPostAt, now)}` : "아직 올린 기록이 없어요");
}

export function NeighborRow({ neighbor, onAction }: { neighbor: NeighborItem; onAction: () => void }) {
  return (
    <li className="flex h-[72px] items-center gap-3 bg-bg-default pr-3">
      <Link href={`/users/${neighbor.id}`} className="flex min-w-0 flex-1 items-center gap-3 self-stretch pl-gutter">
        <Avatar src={neighbor.avatarUrl} className="size-12" />
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-body-1-bold text-text-primary">{neighbor.nickname}</span>
          <span className="truncate text-caption-1-regular text-text-tertiary">{neighborSub(neighbor)}</span>
        </span>
      </Link>
      <button
        type="button"
        aria-label={`${neighbor.nickname} 님 이웃 끊기`}
        onClick={onAction}
        className="shrink-0 rounded-[10px] bg-bg-subtle px-3 lift-py-[7px] text-caption-1-medium text-text-secondary"
      >
        이웃 끊기
      </button>
    </li>
  );
}
