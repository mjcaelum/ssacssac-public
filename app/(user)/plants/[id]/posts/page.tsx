// M-MG-04 이 식물의 기록 · 전체 (v1.6 새 화면, Figma 2484:20623). 제목 "{별명} 기록", 월 구분 3열 격자(30개씩), FAB "기록하기".
// 하단 탭 없는 하위 화면이라 FAB은 화면 아래에 붙인다. 내 식물이 아니면 빈 결과라 notFound.
import { notFound } from "next/navigation";
import { Fab } from "@/components/user/Fab";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { getPlantPosts } from "@/lib/server/actions/plants";
import { PlantPostsGrid } from "./PlantPostsGrid";

export default async function PlantPostsPage({ params }: PageProps<"/plants/[id]/posts">) {
  const { id } = await params;
  const { plantName, posts } = await getPlantPosts(id);
  if (!plantName) notFound();
  return (
    <div className={pageShell.default}>
      <NavBar title={`${plantName} 기록`} backHref={`/plants/${id}`} />
      <main className="flex flex-1 flex-col gap-5 px-gutter-card pt-2 pb-[calc(var(--fab-bottom-bare)+var(--fab-h)+var(--fab-end-gap)+env(safe-area-inset-bottom))]">
        <PlantPostsGrid plantId={id} initial={posts} />
      </main>
      <Fab href={`/posts/new?plant=${id}`} bare />
    </div>
  );
}
