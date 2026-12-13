// 왼쪽 목록 + 오른쪽 편집 화면(식물 정보·환경활동·광고 배너·싹싹레터)의 왼쪽 목록 틀과 조각.
import type { ReactNode } from "react";

const widths = { 300: "w-[300px]", 400: "w-[400px]" } as const;

export function AdminListPanel({ label, width, children }: { label: string; width: keyof typeof widths; children: ReactNode }) {
  return (
    <nav aria-label={label} className={`flex ${widths[width]} shrink-0 flex-col gap-0.5 rounded-card border border-border-default bg-bg-default p-2`}>
      {children}
    </nav>
  );
}

/** "식물 N종" 같은 머리 줄 */
export function AdminListHeading({ children }: { children: ReactNode }) {
  return <p className="px-3.5 pb-1.5 pt-2.5 text-label-bold text-text-secondary">{children}</p>;
}

export function AdminListEmpty({ children }: { children: ReactNode }) {
  return <p className="px-3.5 py-3 text-body-2-regular text-text-tertiary">{children}</p>;
}

/** 항목 제목(고른 항목은 초록) */
export function AdminListTitle({ on, children }: { on: boolean; children: ReactNode }) {
  return <span className={`truncate text-body-2-bold ${on ? "text-text-brand" : "text-text-primary"}`}>{children}</span>;
}

/** 오른쪽에 아무것도 안 골랐을 때 안내 박스 */
export function AdminPlaceholder({ children }: { children: ReactNode }) {
  return <p className="rounded-card border border-border-default bg-bg-default p-6 text-body-2-regular text-text-tertiary">{children}</p>;
}
