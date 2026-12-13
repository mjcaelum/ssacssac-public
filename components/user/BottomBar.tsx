"use client";
// Figma BottomBar (2482:35218) = TabBar v1.5(2299:9886) 알약 + 뒤 배경 페이드. 홈 / 관리 / 피드 / 소모임 / MY.
// 알약은 화면 좌우 32 안쪽에 뜨고, 뒤에는 그 화면 배경색으로 페이드(회색 허브 화면은 bg/subtle, 나머지는 흰색).
// 지금 탭을 다시 누르면 맨 위로 올린다(이동은 하지 않음). 다른 사람 피드(/users/*)는 피드 탭이 켜진다(03-structure 라우트 표).
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconTabCare, IconTabFeed, IconTabGroup, IconTabHome, IconTabMy } from "@/components/icons";

const tabs = [
  { href: "/home", label: "홈", Icon: IconTabHome },
  { href: "/manage", label: "관리", Icon: IconTabCare },
  { href: "/feed", label: "피드", Icon: IconTabFeed },
  { href: "/groups", label: "소모임", Icon: IconTabGroup },
  { href: "/my", label: "MY", Icon: IconTabMy },
] as const;

// 화면 규칙(2489:20734) 1. 배경: 회색 + 흰 카드 허브 화면
const SUBTLE_BG = ["/home", "/manage", "/groups"];

export function BottomBar() {
  const pathname = usePathname();
  const current = pathname.startsWith("/users/") ? "/feed" : tabs.find((t) => pathname.startsWith(t.href))?.href;
  const fade = SUBTLE_BG.some((p) => pathname.startsWith(p))
    ? "from-bg-subtle/0 via-bg-subtle/85 to-bg-subtle"
    : "from-bg-default/0 via-bg-default/85 to-bg-default";
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 bottom-0 z-(--z-nav) mx-auto max-w-app bg-linear-to-b via-35% to-60% px-8 pt-(--tabbar-top) pb-[calc(var(--tabbar-bottom)+env(safe-area-inset-bottom))] ${fade}`}
    >
      <nav
        aria-label="하단 탭"
        className="pointer-events-auto flex h-(--tabbar-pill) items-center rounded-[30px] border border-bg-default bg-bg-default px-2 shadow-bottom-bar"
      >
        {tabs.map(({ href, label, Icon }) => {
          const active = href === current;
          return (
            <Link
              key={href}
              href={href}
              data-tab={href}
              aria-current={active ? "page" : undefined}
              onClick={(e) => {
                if (!active) return;
                window.scrollTo({ top: 0, behavior: "smooth" });
                if (pathname === href) e.preventDefault(); // 같은 탭이면 이동하지 않아 피드 필터가 그대로 남는다
              }}
              className={`flex flex-1 flex-col items-center gap-1 ${
                active ? "text-caption-2-bold text-bg-button" : "text-caption-2-medium text-text-tertiary"
              }`}
            >
              {/* 고른 탭의 글자·아이콘은 초록 버튼과 같은 색(globals.css --color-bg-button) */}
              <Icon active={active} className={`size-6 ${active ? "text-bg-button" : "text-text-tertiary"}`} />
              {label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
