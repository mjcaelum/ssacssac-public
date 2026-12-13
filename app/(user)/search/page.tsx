// M-FD-03 검색 (Figma 2066:10409, 결과 없음 2100:14377). 피드 탭 상단 검색에서 연다. /search?q=
// 공개 글의 내용·닉네임·식물 이름. 결과는 피드와 같은 2열 무한 스크롤(FeedGrid).
import { EmptyState } from "@/components/user/EmptyState";
import { FeedGrid } from "@/components/user/FeedGrid";
import { pageShell } from "@/components/user/pageShell";
import { searchPosts } from "@/lib/server/actions/feed";
import { SearchBar } from "./SearchBar";

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const { q: raw } = await searchParams;
  const q = typeof raw === "string" ? raw.trim() : "";
  const result = q ? await searchPosts(q) : null;
  return (
    <main className={pageShell.default}>
      <SearchBar initial={q} />
      {result && result.total === 0 && (
        <div className="pt-[243px] pb-10">
          <EmptyState title={`‘${q}’ 검색 결과가 없어요`} body={<>식물 이름, 닉네임, 글 내용으로<br />다시 찾아 보세요.</>} />
        </div>
      )}
      {result && result.total > 0 && (
        <div className="flex flex-col gap-3 px-gutter-card pt-1 pb-10">
          <p className="text-caption-1-medium text-text-tertiary">기록 {result.total}개</p>
          <FeedGrid key={q} source={{ kind: "search", q }} cacheKey={`search:${q}`} initial={result} emptyText="" />
        </div>
      )}
    </main>
  );
}
