"use client";
// M-C-01 목록: Card/Group 20개씩 무한 스크롤. 내 소모임이 비면 빈 상태(설계서 9장 Claude 결정 문구),
// 전체 소모임은 끝까지 읽으면 맨 아래 "원하는 소모임이 없나요?" 카드(→ 모임 만들기).
import Image from "next/image";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { CardGroup } from "@/components/user/CardGroup";
import { LoadMoreFooter } from "@/components/user/LoadMoreFooter";
import { SeedDoctor } from "@/components/user/SeedDoctor";
import { useMorePages } from "@/components/user/useMorePages";
import { getGroups } from "@/lib/server/actions/groups";
import type { GroupCard, Page } from "@/types/contracts";

const brandButton = `flex ${buttonClass("primary", "m")}`;

export function GroupList({ tab, initial }: { tab: "mine" | "all"; initial: Page<GroupCard> }) {
  const { items, done, status, retry, sentinel } = useMorePages(initial, (cursor) => getGroups(tab, cursor));

  if (tab === "mine" && items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 px-10 pt-16 text-center">
        <SeedDoctor situation="empty" height={120} alt="" />
        <p className="text-title-3 text-text-primary">아직 가입한 모임이 없어요</p>
        <p className="text-body-2-regular break-keep text-text-secondary">같은 식물을 키우는 사람들과 함께해요</p>
        <Link href="/groups?tab=all" replace className={`mt-2 w-40 ${brandButton}`}>
          전체 소모임 보기
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-gutter-card pt-4 pb-4">
      {items.map((g) => (
        <CardGroup key={g.id} href={`/groups/${g.id}`} name={g.name} coverUrl={g.coverUrl} coverCrop={g.coverCrop} speciesName={g.speciesName} intro={g.intro} memberCount={g.memberCount} capacity={g.capacity} closed={g.closed} />
      ))}
      {!done && (
        <LoadMoreFooter variant="plain" sentinel={sentinel} error={status === "error"} onRetry={retry}>
          불러오는 중
        </LoadMoreFooter>
      )}
      {done && tab === "all" && (
        <section className="flex flex-col gap-4 rounded-card bg-bg-brand-weak p-5">
          <div className="flex items-center gap-3">
            <Image src="/assets/icon3d/lightbulb.png" alt="" width={36} height={36} />
            <div className="flex min-w-0 flex-col gap-0.5">
              <p className="text-body-1-bold text-text-primary">원하는 소모임이 없나요?</p>
              <p className="text-caption-1-regular break-keep text-text-secondary">같은 식물을 키우는 사람들을 만나보세요.</p>
            </div>
          </div>
          <Link href="/groups/new" className={`h-12 ${brandButton}`}>
            직접 모임 만들기
          </Link>
        </section>
      )}
    </div>
  );
}
