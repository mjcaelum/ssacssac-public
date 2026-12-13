// Figma Button/FAB (2482:36714): 종류=기록하기(+ → 새 기록 M-MY-02) / 글쓰기(연필, 소모임 화면).
// v1.6: 탭 레이아웃에 두지 않고 화면마다 둔다(피드·MY·이 식물의 기록 = 기록하기, 소모임 화면 = 글쓰기).
// 기본 위치는 하단 탭(BottomBar) 알약 위 16px 가운데(98 = 알약 아래 16 + 알약 66 + 16).
// 하단 탭이 없는 화면은 bare: 바닥에서 --fab-bottom-bare(24). 그 화면 본문 아래 여백은 --fab-bottom-bare + --fab-h + --fab-end-gap.
import Link from "next/link";
import { IconEdit, IconPlus } from "@/components/icons";

type Props = {
  kind?: "기록하기" | "글쓰기";
  href?: string;
  bare?: boolean;
};

export function Fab({ kind = "기록하기", href = "/posts/new", bare = false }: Props) {
  const Icon = kind === "글쓰기" ? IconEdit : IconPlus;
  const bottom = bare
    ? "bottom-[calc(var(--fab-bottom-bare)+env(safe-area-inset-bottom))]"
    : "bottom-[calc(var(--tabbar-bottom)+var(--tabbar-pill)+16px+env(safe-area-inset-bottom))]";
  return (
    <div className={`pointer-events-none fixed inset-x-0 z-(--z-nav) mx-auto flex max-w-app justify-center ${bottom}`}>
      <Link
        href={href}
        className="pointer-events-auto flex h-(--fab-h) items-center gap-1.5 lift-h rounded-full bg-bg-button px-5 text-body-2-bold text-text-on-brand shadow-fab"
      >
        <Icon className="size-5" />
        {kind}
      </Link>
    </div>
  );
}
