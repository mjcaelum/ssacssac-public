// M-C-06 모임 관리 목록 조각(시안 2482:23541 · 게시판 2527:21368): 묶음 제목 + 56px 줄(이름 · 값 · 오른쪽 아이콘), 구분선, ⓘ 안내.
// 줄은 href면 링크, onClick이면 버튼, 둘 다 없으면 그냥 줄. danger(모임 닫기·지우기)는 빨간 글자에 아이콘 없음.
import Link from "next/link";
import type { ReactNode } from "react";
import { IconChevronRight, IconInfo } from "@/components/icons";
import { sheetActionRowClass } from "@/components/ui/SheetOptionRow";

export function ManageSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1">
      <h2 className="px-gutter text-caption-1-medium text-text-tertiary">{title}</h2>
      <div className="flex flex-col">{children}</div>
    </section>
  );
}

export const ManageDivider = () => <div role="separator" className="mx-gutter h-px bg-border-default" />;

export function ManageNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-1.5 px-gutter text-caption-2-medium text-text-tertiary">
      <IconInfo className="size-4 shrink-0" />
      {children}
    </p>
  );
}

type RowProps = {
  label: string;
  value?: string;
  danger?: boolean;
  bold?: boolean;
  trailing?: ReactNode; // 기본 ›. null이면 없음
  href?: string;
  onClick?: () => void;
  ariaLabel?: string;
};

export function ManageRow({ label, value, danger = false, bold = false, trailing, href, onClick, ariaLabel }: RowProps) {
  const icon = trailing === undefined ? (danger ? null : <IconChevronRight className="size-5 text-icon-subtle" />) : trailing;
  const body = (
    <>
      <span className={`flex-1 truncate ${bold ? "text-body-1-bold" : "text-body-1-medium"} ${danger ? "text-text-danger" : "text-text-primary"}`}>{label}</span>
      {value && <span className="max-w-[60%] truncate text-body-2-regular text-text-tertiary">{value}</span>}
      {icon && <span className="flex shrink-0 text-icon-subtle">{icon}</span>}
    </>
  );
  const cls = "flex h-14 w-full items-center gap-2 px-gutter text-left";
  if (href)
    return (
      <Link href={href} className={cls} aria-label={ariaLabel}>
        {body}
      </Link>
    );
  if (onClick)
    return (
      <button type="button" onClick={onClick} className={cls} aria-label={ariaLabel} aria-haspopup="dialog">
        {body}
      </button>
    );
  return <div className={cls}>{body}</div>;
}

/** 시트 안 한 줄 동작(멤버 메뉴 2482:23666, 게시판 메뉴 2527:21467). danger면 빨강 */
export function ManageSheetAction({ label, danger = false, onClick }: { label: string; danger?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`${sheetActionRowClass} ${danger ? "text-text-danger" : "text-text-primary"}`}
    >
      {label}
    </button>
  );
}
