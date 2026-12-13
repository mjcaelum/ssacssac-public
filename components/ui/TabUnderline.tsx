// 클라이언트 지시어 없음: onClick을 넘기는 쪽(RouteTabs)이 클라이언트 컴포넌트여야 한다.
// Figma Tab/Underline (2482:23829): 밑줄 탭 한 칸(소모임 탭 내 소모임/전체 소모임, MY 내 피드/환경활동).
// 고른 칸은 Body 1 Bold 검정 + 2px 검정 밑줄, 아닌 칸은 Body 1 Medium 회색. 높이 48, 칸은 줄을 나눠 채운다.
import type { ButtonHTMLAttributes } from "react";

export function TabUnderline({ selected, className = "", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { selected: boolean }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={selected}
      className={`flex h-12 flex-1 flex-col items-center justify-end gap-2.5 pt-3 ${selected ? "text-body-1-bold text-text-primary" : "text-body-1-medium text-text-tertiary"} ${className}`}
      {...props}
    >
      {children}
      <span className={`h-0.5 w-full rounded-[1px] ${selected ? "bg-text-primary" : ""}`} />
    </button>
  );
}
