// Figma TopBar/Tab (2491:20156): 탭 첫 화면(관리·피드·소모임·MY) 상단 바. 제목 Title 1 왼쪽, 오른쪽 끝에 동작 하나.
// action=아이콘(24, icon/default) · 텍스트(Label/Medium, text/brand) · 없음. 높이 56, 좌우 20 (화면 규칙 7. 상단 바).
// 동작은 쓰는 곳에서 Link/button으로 넘긴다. 텍스트 동작은 topBarTextActionStrong 클래스를 쓴다.
import type { ReactNode } from "react";

/** 상단 바 오른쪽 글자 동작("식물 추가", "모임 만들기", 소모임 상세 "관리"): 한 단계 진한 초록(green-600, mj 2026-12-09) */
export const topBarTextActionStrong = "text-label-medium text-primitive-green-600";
export const topBarIconAction = "text-icon-default";

export function TopBarTab({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <header className="box-content flex h-(--topbar-h) items-center justify-between px-gutter pt-[env(safe-area-inset-top)]">
      <h1 className="text-title-1 text-text-primary">{title}</h1>
      {action}
    </header>
  );
}
