// M-C-03 환경활동 목록 (Figma 2482:22049, "신청하셨나요?" 팝업 2527:21747). 하단 탭 없는 하위 화면.
// /activities?tab=open|closed&group={id}: group이 있으면 "신청했어요" 기록에 그 모임을 남긴다(멤버일 때만, 서버가 거름).
import { NavBar } from "@/components/user/NavBar";
import { RouteTabs } from "@/components/user/RouteTabs";
import { pageShell } from "@/components/user/pageShell";
import { getActivities } from "@/lib/server/queries/activities";
import { ActivityList } from "./ActivityList";

export default async function ActivitiesPage({ searchParams }: PageProps<"/activities">) {
  const sp = await searchParams;
  const tab = sp.tab === "closed" ? "closed" : "open";
  const group = typeof sp.group === "string" ? sp.group : null;
  const cards = await getActivities(tab, group ?? undefined);
  const href = (t: string) => `/activities?tab=${t}${group ? `&group=${group}` : ""}`;
  return (
    <div className={pageShell.default}>
      <NavBar title="환경활동" backHref={group ? `/groups/${group}` : "/groups"} />
      <RouteTabs
        label="환경활동"
        tabs={[
          { label: "진행 중", href: href("open"), selected: tab === "open" },
          { label: "마감", href: href("closed"), selected: tab === "closed" },
        ]}
      />
      <ActivityList key={tab} cards={cards} groupId={group} />
    </div>
  );
}
