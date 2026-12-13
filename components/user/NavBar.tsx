"use client";
// Figma NavBar type=Back (7:2633): 뒤로 · 제목 · 오른쪽 동작. type=Main은 TopBar/Home으로 바뀌어 만들지 않는다.
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { IconChevronLeft } from "@/components/icons";

// subtle: 회색 배경 화면(배송 현황 M-HM-03)에서 바 배경 없이
// backHref: 주소를 바로 열거나 새로 고쳐도 늘 그 화면으로(기록이 없으면 back()이 엉뚱한 곳으로 간다)
// onBack: 뒤로 가기 전에 화면이 먼저 묻는다(기록하기 나가기 확인)
export function NavBar({
  title,
  action,
  subtle = false,
  backHref,
  onBack,
}: {
  title: string;
  action?: ReactNode;
  subtle?: boolean;
  backHref?: string;
  onBack?: () => void;
}) {
  const router = useRouter();
  return (
    <header className={`flex h-(--topbar-h) box-content items-center gap-1 pt-[env(safe-area-inset-top)] pr-gutter pl-3 ${subtle ? "" : "bg-bg-default"}`}>
      <button type="button" aria-label="뒤로" onClick={() => (onBack ? onBack() : backHref ? router.replace(backHref) : router.back())} className="p-1.5 text-icon-default">
        <IconChevronLeft className="size-6" strokeWidth={2.2} />
      </button>
      <h1 className="flex-1 truncate text-title-3 text-text-primary">{title}</h1>
      {action}
    </header>
  );
}
