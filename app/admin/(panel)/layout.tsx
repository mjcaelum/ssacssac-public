// 운영자 사이드바 레이아웃(1440×900 기준). 로그인 검사는 proxy.ts(/admin/* → /admin/login)가 한다.
import { Suspense } from "react";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { listSeasons } from "@/lib/server/queries/admin";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const seasons = await listSeasons();
  return (
    // 좁은 창: 화면 폭을 넘는 부분은 자른다. hidden이 아니라 clip이어야 사이드바 sticky가 유지된다.
    <div className="flex min-h-screen overflow-x-clip bg-bg-subtle">
      {/* fallback 칸은 AdminSidebar의 aside와 같은 너비(w-60)·테두리여야 화면이 안 흔들린다 */}
      <Suspense fallback={<div className="w-60 shrink-0 border-r border-border-default bg-bg-default" />}>
        <AdminSidebar seasons={seasons} />
      </Suspense>
      <main className="flex min-w-0 flex-1 flex-col gap-6 px-10 pt-8 pb-10">{children}</main>
    </div>
  );
}
