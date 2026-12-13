// A-CT-04 홈 광고 배너(시즌과 무관). 고른 배너 ?id=(new면 추가)
import { BannersView } from "@/components/admin/BannersView";
import { listBanners } from "@/lib/server/queries/admin";

export default async function Page({ searchParams }: PageProps<"/admin/banners">) {
  const sp = await searchParams;
  return <BannersView banners={await listBanners()} selectedId={typeof sp.id === "string" ? sp.id : null} />;
}
