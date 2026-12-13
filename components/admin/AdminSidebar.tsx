"use client";
// Figma Admin/Sidebar v1.3 (2017:4574). 시즌 선택은 ?season=<id>. 시즌 단위 메뉴(신청 명단~싹싹레터)만 링크에 시즌을 붙인다.
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { IconChevronDown } from "@/components/icons";
import { Logo } from "@/components/ui/Logo";
import { Tag } from "@/components/ui/Tag";
import { adminSignOut } from "./api";
import { AdminSidebarItem } from "./AdminSidebarItem";
import type { SeasonListItem } from "@/types/contracts";
import { phaseLabel, resolveSeason } from "./season";

const menus = [
  { href: "/admin/seasons", label: "시즌 설정", seasonScoped: false },
  { href: "/admin/applicants", label: "신청 명단", seasonScoped: true },
  { href: "/admin/delivery", label: "배송 관리", seasonScoped: true },
  { href: "/admin/care", label: "이번 주 돌봄", seasonScoped: true },
  { href: "/admin/guide", label: "싹싹레터", seasonScoped: true },
  { href: "/admin/species", label: "식물 정보", seasonScoped: false },
  { href: "/admin/banners", label: "홈 광고 배너", seasonScoped: false },
  { href: "/admin/feed", label: "피드 관리", seasonScoped: false },
  { href: "/admin/groups", label: "소모임 관리", seasonScoped: false },
  { href: "/admin/activities", label: "환경활동", seasonScoped: false },
  { href: "/admin/settings", label: "서비스 설정", seasonScoped: false },
];

export function AdminSidebar({ seasons }: { seasons: SeasonListItem[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const current = resolveSeason(seasons, searchParams.get("season"));

  function selectSeason(id: string) {
    const params = new URLSearchParams(searchParams);
    params.set("season", id);
    router.replace(`${pathname}?${params}`);
  }

  // aside의 w-60은 app/admin/(panel)/layout.tsx의 Suspense fallback 칸과 같게
  return (
    <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col gap-1 border-r border-border-default bg-bg-default px-4 pt-7 pb-6">
      <div className="flex items-center gap-2 px-2 pb-5">
        <Logo />
        <Tag tone="grey">관리자</Tag>
      </div>
      <div className="relative flex items-center gap-2 rounded-md border border-border-default px-3.5 py-2.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-border-brand">
        <div className="flex min-w-0 flex-1 flex-col whitespace-nowrap">
          <span className="text-caption-2-medium text-text-tertiary">시즌</span>
          <span className="text-body-2-bold text-text-primary">{current ? `${current.number}기 · ${phaseLabel[current.phase]}` : "시즌 없음"}</span>
        </div>
        <IconChevronDown className="size-[18px] shrink-0 text-primitive-grey-700" aria-hidden />
        <select
          aria-label="시즌"
          value={current?.id ?? ""}
          disabled={!current}
          onChange={(e) => selectSeason(e.target.value)}
          className="absolute inset-0 cursor-pointer opacity-0 disabled:cursor-default"
        >
          {seasons.map((s) => (
            <option key={s.id} value={s.id}>
              {s.number}기 · {phaseLabel[s.phase]}
            </option>
          ))}
        </select>
      </div>
      <nav aria-label="관리자 메뉴" className="mt-4 flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto [scrollbar-color:var(--color-border-strong)_transparent] [scrollbar-width:thin]">
        {menus.map((m) => (
          <AdminSidebarItem
            key={m.href}
            href={m.seasonScoped && current ? `${m.href}?season=${current.id}` : m.href}
            active={pathname === m.href || pathname.startsWith(`${m.href}/`)}
          >
            {m.label}
          </AdminSidebarItem>
        ))}
      </nav>
      <button
        type="button"
        onClick={async () => {
          await adminSignOut();
          router.replace("/admin/login");
        }}
        className="mt-3 shrink-0 self-start px-2 text-caption-1-medium text-text-tertiary"
      >
        담당자 · 로그아웃
      </button>
    </aside>
  );
}
