// M-MG-02 식물 상세 (v1.6 Figma 2482:20257). 내 식물이 아니면 getPlantDetail이 notFound.
// 싹싹레터 배너는 없앴다(mj 2026-12-09, 싹싹레터는 홈 카드로 연다).
// 위에서부터 Card/Plant Hero(대표 사진 · 이름 · 태그 · 둔 곳 · D+N), 물 주기, 기온 안내, 이 식물의 기록.
import Image from "next/image";
import Link from "next/link";
import { IconChevronRight, IconLock } from "@/components/icons";
import { Tag } from "@/components/ui/Tag";
import { CardPlantHero } from "@/components/user/CardPlantHero";
import { josa, monthDot } from "@/components/user/format";
import { moreLinkClass } from "@/components/user/moreLink";
import { NavBar } from "@/components/user/NavBar";
import { LOCATION_LABEL, seasonTagTone } from "@/components/user/plantText";
import { seasonTag } from "@/components/user/postText";
import { pageShell } from "@/components/user/pageShell";
import { todaySeoul } from "@/lib/domain/dates";
import { getPlantDetail } from "@/lib/server/queries/manage";
import type { PlantDetail, SeedTag, TempAlert } from "@/types/contracts";
import { PlantPhoto } from "./PlantPhoto";
import { WateringCard } from "./WateringCard";

function SeedTagView({ tag }: { tag: SeedTag }) {
  if (tag.tone === "active" && tag.week) return <Tag tone="solid">{tag.week}주차</Tag>;
  return <Tag tone={seasonTagTone(tag)}>{seasonTag(tag.seasonNumber)}</Tag>;
}

// 문구는 시안(Alert/Weather) 예시 기준. 더위 문구는 시안이 없어 같은 꼴로 지었다
function alertText(a: TempAlert, nickname: string) {
  return a.kind === "cold"
    ? { title: `오늘 밤 ${a.tmin}℃예요`, body: `${josa(nickname, "은", "는")} ${a.limit}℃ 아래에서 상해요. 안쪽으로 옮겨 주세요.` }
    : { title: `오늘 낮 ${a.tmax}℃예요`, body: `${josa(nickname, "은", "는")} ${a.limit}℃ 넘으면 힘들어해요. 그늘로 옮겨 주세요.` };
}

function Posts({ plantId, posts, postCount }: { plantId: string; posts: PlantDetail["posts"]; postCount: number }) {
  return (
    <section aria-label="이 식물의 기록" className="flex flex-col gap-3.5 rounded-card bg-bg-default p-5">
      <div className="flex items-center gap-1.5">
        <h2 className="text-title-3 text-text-primary">이 식물의 기록</h2>
        <span className="text-title-3 text-text-brand">{postCount}</span>
        <span className="flex-1" />
        <Link href={`/posts/new?plant=${plantId}`} className={moreLinkClass}>
          기록하기
          <IconChevronRight className="size-3.5" />
        </Link>
      </div>
      {posts.length === 0 ? (
        <p className="py-4 text-center text-label-regular text-text-tertiary">아직 이 식물로 올린 기록이 없어요</p>
      ) : (
        <ul className="grid grid-cols-3 gap-2">
          {posts.map((post) => (
            <li key={post.id}>
              <Link href={`/posts/${post.id}`} className="relative block h-24 overflow-hidden rounded-thumb bg-bg-placeholder">
                {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진 */}
                <img src={post.photoUrl} alt={post.bodyPreview || `${monthDot(post.date)} 기록`} className="size-full object-cover" />
                <span className="absolute bottom-2 left-2 rounded-sm bg-text-primary px-1.5 lift-py-0.5 text-caption-3-bold text-text-on-brand">
                  {monthDot(post.date)}
                </span>
                {post.isPrivate && (
                  <span className="absolute top-2 right-2 rounded-full bg-text-primary/60 p-1 text-text-on-brand">
                    <IconLock className="size-3" />
                    <span className="sr-only">나만 보기</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
      {/* 상세에는 최대 9개만 오므로 그보다 많을 때만(QA V6 user F3) */}
      {postCount > posts.length && (
        <Link href={`/plants/${plantId}/posts`} className="flex items-center justify-center gap-0.5 text-caption-1-medium text-text-tertiary">
          전체 보기
          <IconChevronRight className="size-3.5" />
        </Link>
      )}
    </section>
  );
}

export default async function PlantDetailPage({ params }: PageProps<"/plants/[id]">) {
  const { id } = await params;
  const { plant, watering, tempAlert, needsRegion, posts, postCount, hasPostPhotos } = await getPlantDetail(id);
  const today = todaySeoul();
  const alert = tempAlert && alertText(tempAlert, plant.nickname);

  return (
    <div className={pageShell.subtle}>
      <NavBar
        title=""
        subtle
        action={
          <Link href={`/plants/${plant.id}/edit`} className="text-label-medium text-text-tertiary">
            편집
          </Link>
        }
      />
      <main className="flex flex-col gap-3 px-gutter-card pt-1 pb-[max(24px,env(safe-area-inset-bottom))]">
        <CardPlantHero
          photo={<PlantPhoto plantId={plant.id} imageUrl={plant.imageUrl} hasCustomPhoto={plant.hasCustomPhoto} hasPostPhotos={hasPostPhotos} />}
          nickname={plant.nickname}
          tag={plant.seedTag && <SeedTagView tag={plant.seedTag} />}
          meta={[plant.speciesName !== plant.nickname && plant.speciesName, LOCATION_LABEL[plant.location], `D+${plant.daysGrown}`]
            .filter(Boolean)
            .join(" · ")}
        />

        <WateringCard plantId={plant.id} watering={watering} today={today} />

        {alert && (
          <section role="status" className="flex items-center gap-3 rounded-card bg-bg-accent-weak p-4">
            <Image src="/assets/icon3d/caution.png" alt="" width={36} height={36} className="shrink-0" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="text-body-2-bold text-text-primary">{alert.title}</p>
              <p className="text-caption-1-regular text-text-secondary">{alert.body}</p>
              <p className="text-caption-2-medium text-text-tertiary">기상청</p>
            </div>
          </section>
        )}
        {needsRegion && (
          <Link href="/settings" className="flex items-center gap-1 rounded-card bg-bg-default px-4 py-3.5 text-label-medium text-text-secondary">
            <span className="flex-1">우리 동네를 고르면 추운 날 알려 드려요</span>
            <IconChevronRight className="size-4 text-icon-subtle" />
          </Link>
        )}

        <Posts plantId={plant.id} posts={posts} postCount={postCount} />
      </main>
    </div>
  );
}
