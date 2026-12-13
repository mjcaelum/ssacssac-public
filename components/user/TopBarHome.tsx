// Figma TopBar/Home 피드백 반영(2733:42972): "싹싹" 글자 로고 · 알림 · 설정, 아이콘은 44 터치 영역(오른쪽 끝 10).
// 높이는 시안 60에서 48로 줄였다(위아래 여백 6씩 감소, 44 터치 영역은 그대로 들어간다).
// mj 결정 2026-11-22: 시안의 검색 자리는 빼고 설정을 둔다. 검색은 피드 탭에서만.
import Link from "next/link";
import { IconBell, IconSetting, LogoWordmark } from "@/components/icons";
import { NewDot } from "@/components/ui/Badge";

const iconBox = "relative flex size-11 items-center justify-center text-icon-default";

export function TopBarHome({ hasUnread }: { hasUnread: boolean }) {
  return (
    <header className="box-content flex h-12 items-center pt-[env(safe-area-inset-top)] pr-2.5 pl-gutter">
      <h1 className="flex-1">
        <LogoWordmark className="text-text-primary" />
      </h1>
      <Link href="/notifications" aria-label={hasUnread ? "알림, 새 알림 있음" : "알림"} className={iconBox}>
        {/* 종 그림은 상자보다 작아(24 상자에서 15×16.5) 28 상자로 키운다: 그림 17.5×19.3, 톱니바퀴(24 상자에서 18×20)와 비슷해진다. 선 굵기는 2px 유지 */}
        <IconBell className="size-7" strokeWidth={1.7} />
        {/* 새 알림 점: 종이 커진 만큼 오른쪽 위로 옮김(24일 때 top 12 · left 27) */}
        {hasUnread && <NewDot className="absolute top-[11px] left-7" />}
      </Link>
      <Link href="/settings" aria-label="설정" className={iconBox}>
        <IconSetting className="size-6" />
      </Link>
    </header>
  );
}
