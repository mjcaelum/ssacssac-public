// A-FD-01 피드 관리. ?tab=posts|comments|reports, ?q=, ?cursor=(다음 쪽)
import { FeedAdminView } from "@/components/admin/FeedAdminView";
import { pickParam } from "@/components/admin/season";
import { listCommentsAdmin, listPostsAdmin, listReportedPostsAdmin } from "@/lib/server/queries/admin-feed";

export default async function Page({ searchParams }: PageProps<"/admin/feed">) {
  const sp = await searchParams;
  const one = pickParam(sp);
  const q = one("q") ?? "";
  const cursor = one("cursor");
  const opts = { q: q || undefined, cursor };
  const tab = one("tab");
  // 탭 제목의 "신고 N"은 신고 탭 첫 쪽의 개수(계약에 전체 개수 함수가 없다)
  const all = await listReportedPostsAdmin();
  const reportTotal = all.items.length;
  const reports = tab === "reports" && (q || cursor) ? await listReportedPostsAdmin(opts) : all;
  if (tab === "comments") return <FeedAdminView tab="comments" q={q} cursor={cursor} reportTotal={reportTotal} data={await listCommentsAdmin(opts)} />;
  if (tab === "reports") return <FeedAdminView tab="reports" q={q} cursor={cursor} reportTotal={reportTotal} data={reports} />;
  return <FeedAdminView tab="posts" q={q} cursor={cursor} reportTotal={reportTotal} data={await listPostsAdmin(opts)} />;
}
