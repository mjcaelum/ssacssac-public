// Figma 설정 화면의 흰 카드(기본 정보 2017:4862)와 "항목" 줄(라벨 140 + 입력 + 도움말).
import type { ReactNode } from "react";

/** 흰 카드 클래스. AdminCard를 못 쓰는 곳(<form>·제목이 라벨인 카드)이 같은 값을 쓰도록 한 곳에 둔다. TIGHT는 폼 칸 간격이 14px인 편집 카드. */
export const ADMIN_CARD_CLASS = "flex flex-col gap-4 rounded-card border border-border-default bg-bg-default p-6";
export const ADMIN_CARD_TIGHT_CLASS = "flex flex-col gap-3.5 rounded-card border border-border-default bg-bg-default p-6";

export function AdminCard({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`${ADMIN_CARD_CLASS} ${className}`}>
      <h2 className="text-title-3 text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

/** label은 <label htmlFor>로 연결한다. labelWidth는 시안의 140(복사 카드는 60). */
export function AdminField({ label, htmlFor, hint, labelWidth = "w-[140px]", children }: { label: string; htmlFor?: string; hint?: string; labelWidth?: string; children: ReactNode }) {
  return (
    <div className="flex items-start gap-4">
      <label htmlFor={htmlFor} className={`${labelWidth} shrink-0 pt-[13px] text-label-medium text-text-secondary`}>
        {label}
      </label>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        {children}
        {hint && <p className="text-caption-1-regular text-text-tertiary">{hint}</p>}
      </div>
    </div>
  );
}
