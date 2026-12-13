// M-MY-01 MY (v1.6 Figma 2482:21296 내 피드, 2482:21241 환경활동, 2482:21328 빈 상태, 프로필 사진 시트 2482:21142).
// 상단 바 TopBar/Tab "MY" + 톱니바퀴(→ 설정), 프로필 + "시즌 N 참여 중", "내 이웃 N명 ›", 탭 내 피드 / 환경활동(?tab=activities), FAB "기록하기".
// 내 피드: 내 기록 전체(나만 보기 포함, 배지 표시) 2열 무한 스크롤. 통계 없음. 환경활동: 검토중 / 참여완료 배지(누르지 않음), 20개씩 무한 스크롤(MyActivityList).
import Link from "next/link";
import { IconSetting } from "@/components/icons";
import { buttonClass } from "@/components/ui/Button";
import { EmptyState } from "@/components/user/EmptyState";
import { Fab } from "@/components/user/Fab";
import { FeedGrid } from "@/components/user/FeedGrid";
import { MyBookmarkEntry } from "@/components/user/MyBookmarkEntry";
import { seasonName } from "@/components/user/postText";
import { RouteTabs } from "@/components/user/RouteTabs";
import { TopBarTab, topBarIconAction } from "@/components/user/TopBarTab";
import { getMyActivities } from "@/lib/server/actions/activities";
import { getMyPage } from "@/lib/server/actions/feed";
import { MyActivityList } from "./MyActivityList";
import { ProfilePhoto } from "./ProfilePhoto";

async function Activities() {
  return <MyActivityList initial={await getMyActivities()} />;
}

export default async function MyPage({ searchParams }: PageProps<"/my">) {
  const tab = (await searchParams).tab === "activities" ? "activities" : "posts";
  const { profile, posts, bookmarkCount } = await getMyPage();
  return (
    <main className="flex-1 bg-bg-default">
      <TopBarTab
        title="MY"
        action={
          <Link href="/settings" aria-label="설정" className={topBarIconAction}>
            <IconSetting className="size-6" />
          </Link>
        }
      />
      <section className="flex items-center gap-3.5 px-gutter pt-1">
        <ProfilePhoto avatarUrl={profile.avatarUrl} />
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="truncate text-title-2 text-text-primary">{profile.nickname}</p>
          {profile.participatingSeason && <p className="text-caption-1-medium text-text-brand">{seasonName(profile.participatingSeason)} 참여 중</p>}
        </div>
      </section>
      <div className="mt-3.5 px-gutter-card">
        <MyBookmarkEntry count={bookmarkCount} />
      </div>
      <div className="mt-2">
        <RouteTabs
          label="MY"
          tabs={[
            { label: "내 피드", href: "/my", selected: tab === "posts" },
            { label: "환경활동", href: "/my?tab=activities", selected: tab === "activities" },
          ]}
        />
        <div className="mx-gutter-card h-px bg-border-default" />
      </div>
      {tab === "activities" ? (
        <Activities />
      ) : posts.items.length === 0 ? (
        <div className="pt-[69px] pb-24">
          <EmptyState title="아직 올린 기록이 없어요" body={<>키우는 식물의 오늘을<br />사진 한 장으로 남겨 보세요.</>}>
            <Link href="/posts/new" className={`inline-flex w-40 ${buttonClass("primary", "m")}`}>
              기록하기
            </Link>
          </EmptyState>
        </div>
      ) : (
        <div className="px-gutter-card pt-2 pb-24">
          <FeedGrid source={{ kind: "my" }} cacheKey="my" initial={posts} showAuthor={false} card="my" emptyText="아직 올린 기록이 없어요" />
        </div>
      )}
      {/* 빈 화면에는 가운데 "기록하기"가 있어 플로팅 버튼을 겹쳐 두지 않는다(mj 요청 2026-11-30) */}
      {(tab === "activities" || posts.items.length > 0) && <Fab />}
    </main>
  );
}
