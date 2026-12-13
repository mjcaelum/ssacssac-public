// M-HM-01·02 홈 (피드백 반영 v1.8: 2733:42919 키우기 전 · 2733:42969 식물 1개 · 2733:43031 여러 개).
// 위에서부터 상단 바, 첫 미션 카드(FM), 내 식물, 싹싹레터, 다른 싹싹이 구경하기, 내 소모임, 캠페인 배너.
// 맨 위 확성기 배너 내용(HomeNotice)은 내 식물 카드 맨 아래(식물이 없으면 흰 카드 2738:44022, 있으면 캐러셀 첫 카드).
import { AdBannerCarousel } from "@/components/user/AdBannerCarousel";
import { FirstMissionCard } from "@/components/user/FirstMissionCard";
import { HomeLetterCard } from "@/components/user/HomeLetterCard";
import { HomeMyGroups } from "@/components/user/HomeMyGroups";
import { HomeNotice } from "@/components/user/HomeNotice";
import { HomePlantHero } from "@/components/user/HomePlantHero";
import { HomePopularPosts } from "@/components/user/HomePopularPosts";
import { TopBarHome } from "@/components/user/TopBarHome";
import { todaySeoul } from "@/lib/domain/dates";
import { getHomeData } from "@/lib/server/queries/home";

export default async function HomePage() {
  const home = await getHomeData();
  // 소식이 없으면 HomeNotice가 null이라 아무 자리도 차지하지 않는다
  const notice = <HomeNotice delivery={home.delivery} slot={home.slot} />;
  return (
    <main className="flex-1 bg-bg-subtle">
      <TopBarHome hasUnread={home.hasUnreadNotifications} />
      <div className="flex flex-col gap-3 px-gutter-card pt-3 pb-[46px]">
        {/* 숨김(hidden)은 카드가 직접 본다: 숨긴 뒤 서버가 홈을 다시 그려도 "나중에 할게요" 토스트가 남게 */}
        {home.firstMission && <FirstMissionCard state={home.firstMission} plants={home.myPlants} />}
        <HomePlantHero
          plants={home.myPlants}
          emptyText={home.emptyPlantsText}
          today={todaySeoul()}
          notice={notice}
        />
        {home.letterCard && <HomeLetterCard card={home.letterCard} />}
        <HomePopularPosts posts={home.popularPosts} />
        <HomeMyGroups groups={home.myGroups} />
        {home.adBanners.length > 0 && <AdBannerCarousel banners={home.adBanners} />}
      </div>
    </main>
  );
}
