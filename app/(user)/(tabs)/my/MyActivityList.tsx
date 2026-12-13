"use client";
// MY 환경활동 탭 목록(v1.6 Figma 2482:21241): 검토중 / 참여완료 배지(누르지 않음). 20개씩 무한 스크롤(useMorePages, /plants/[id]/posts와 같음).
import { useCallback } from "react";
import { dotDate } from "@/components/user/format";
import { LoadingMore, LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { PlantThumb } from "@/components/user/PlantThumb";
import { useMorePages } from "@/components/user/useMorePages";
import { getMyActivities } from "@/lib/server/actions/activities";
import type { MyActivity, Page } from "@/types/contracts";
// useMorePages는 줄마다 id가 필요하다(같은 활동은 한 번만 참여하므로 활동 id로 충분)
type Row = MyActivity & { id: string };
const withIds = (p: Page<MyActivity>): Page<Row> => ({ ...p, items: p.items.map((a) => ({ ...a, id: a.activity.id })) });

export function MyActivityList({ initial }: { initial: Page<MyActivity> }) {
  const load = useCallback(async (cursor: string) => withIds(await getMyActivities(cursor)), []);
  const { items, done, status, retry, sentinel } = useMorePages(withIds(initial), load); // 첫 값만 쓰인다

  if (items.length === 0) return <p className="py-24 text-center text-label-regular text-text-tertiary">아직 참여한 환경활동이 없어요</p>;
  return (
    <div className="px-gutter-card pt-3 pb-24">
      <ul className="flex flex-col gap-1">
        {items.map(({ id, activity, status: s }) => (
          <li key={id} className="flex items-center gap-3 py-2">
            <PlantThumb src={activity.imageUrl} className="size-12 rounded-md bg-bg-subtle text-icon-default" iconClassName="size-6" />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-body-1-bold text-text-primary">{activity.title}</span>
              {activity.startsOn && <span className="text-caption-1-regular text-text-tertiary">{dotDate(activity.startsOn)}</span>}
            </span>
            <span className={`shrink-0 rounded-md px-2.5 lift-py-1 text-label-bold text-text-on-brand ${s === "done" ? "bg-bg-brand" : "bg-border-strong"}`}>
              {s === "done" ? "참여완료" : "검토중"}
            </span>
          </li>
        ))}
      </ul>
      {!done && (
        <LoadMoreFooter variant="plain" sentinel={sentinel} error={status === "error"} onRetry={retry}>
          <LoadingMore />
        </LoadMoreFooter>
      )}
    </div>
  );
}
