// 홈 ⑤ 내 소모임 (M-HM-02 2482:19802, 없음 2482:24178). 가입한 모임 최대 3개(List/My Group). 없으면 빈 상태 + "모임 둘러보기"(→ 전체 소모임).
import Link from "next/link";
import { ListMyGroup } from "@/components/user/ListMyGroup";
import type { GroupCard } from "@/types/contracts";

export function HomeMyGroups({ groups }: { groups: GroupCard[] }) {
  if (groups.length === 0) {
    return (
      <section aria-label="내 소모임" className="flex flex-col items-center gap-1 rounded-card bg-bg-default p-5 text-center">
        <p className="text-body-2-bold text-text-primary">아직 가입한 모임이 없어요</p>
        <p className="text-caption-1-regular text-text-tertiary">같은 식물을 키우는 사람들과 함께해요</p>
        <Link href="/groups?tab=all" className="mt-3 flex h-9 items-center lift-h rounded-md bg-bg-button px-3.5 text-label-bold text-text-on-brand">
          모임 둘러보기
        </Link>
      </section>
    );
  }
  return (
    <section aria-label="내 소모임" className="flex flex-col gap-4 rounded-card bg-bg-default p-5">
      <h2 className="text-title-1-mj text-text-primary">내 소모임</h2>
      <ul className="flex flex-col gap-1">
        {groups.map((g) => (
          <li key={g.id}>
            <ListMyGroup href={`/groups/${g.id}`} name={g.name} coverUrl={g.coverUrl} coverCrop={g.coverCrop} speciesName={g.speciesName} subline={g.subline} newPostCount={g.newPostCount} closed={g.closed} />
          </li>
        ))}
      </ul>
    </section>
  );
}
