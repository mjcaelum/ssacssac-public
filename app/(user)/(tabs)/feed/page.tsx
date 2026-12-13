// M-FD-01 피드 탭 (Figma 2066:10049, 씨앗의 숲 필터 2108:14876, 종류 시트 2116:3192).
// 필터는 URL 쿼리(/feed?filter=all|popular|season&season=&week=&species=&sort=). season이 없으면 최신 시즌(예전 링크 ?filter=season&week=M).
import { getFeed } from "@/lib/server/actions/feed";
import { getFeedHeader } from "@/lib/server/queries/feed";
import { FeedView } from "./FeedView";
import { fromSearch, toQuery } from "./feedState";

export default async function FeedPage({ searchParams }: PageProps<"/feed">) {
  const header = await getFeedHeader();
  const state = fromSearch(await searchParams, header.seasonFilters);
  const initial = await getFeed(toQuery(state));
  // 쿼리가 바뀌어 다시 그려지면(새 소식 링크 등) 화면 상태를 새로 시작한다
  return <FeedView key={JSON.stringify(state)} header={header} initialState={state} initial={initial} />;
}
