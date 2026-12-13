// M-C-01 소모임 탭 (Figma 내 소모임 2482:23248, 전체 2482:23284, 모임 만들기 진입 2482:22326).
// TopBar/Tab "소모임" + "모임 만들기", 밑줄 탭 내 소모임 / 전체 소모임. 목록은 getGroups 20개씩 무한 스크롤(GroupList).
import Link from "next/link";
import { RouteTabs } from "@/components/user/RouteTabs";
import { TopBarTab, topBarTextActionStrong } from "@/components/user/TopBarTab";
import { getGroups } from "@/lib/server/actions/groups";
import { GroupList } from "./GroupList";

export default async function GroupsPage({ searchParams }: PageProps<"/groups">) {
  const tab = (await searchParams).tab === "all" ? "all" : "mine";
  const first = await getGroups(tab);
  return (
    <main className="flex flex-1 flex-col bg-bg-subtle">
      <TopBarTab
        title="소모임"
        action={
          <Link href="/groups/new" className={topBarTextActionStrong}>
            모임 만들기
          </Link>
        }
      />
      <RouteTabs
        label="소모임"
        tabs={[
          { label: "내 소모임", href: "/groups?tab=mine", selected: tab === "mine" },
          { label: "전체 소모임", href: "/groups?tab=all", selected: tab === "all" },
        ]}
      />
      <GroupList key={tab} tab={tab} initial={first} />
    </main>
  );
}
