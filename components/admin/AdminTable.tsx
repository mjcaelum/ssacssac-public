// Figma 표 (A-SS-01 2017:4933) + Admin/Table Cell (114:11904). 네이티브 <table>. 칸 폭은 쓰는 화면이 th/td className으로 정한다.
import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from "react";

export function AdminTable({ caption, children }: { caption: string; children: ReactNode }) {
  return (
    <div className="overflow-hidden rounded-card border border-border-default bg-bg-default">
      <table className="w-full border-collapse text-left [&_tbody>tr:last-child>td]:border-b-0">
        <caption className="sr-only">{caption}</caption>
        {children}
      </table>
    </div>
  );
}

/** srLabel: 글자 없는 단추 칸의 머리글(화면에는 안 보이고 스크린리더만 읽는다) */
export function AdminTh({ className = "", srLabel, children, ...props }: ThHTMLAttributes<HTMLTableCellElement> & { srLabel?: string }) {
  return (
    <th scope="col" className={`h-11 border-b border-border-default bg-bg-elevated px-4 text-left align-middle text-caption-1-medium text-text-tertiary ${className}`} {...props}>
      {srLabel ? <span className="sr-only">{srLabel}</span> : children}
    </th>
  );
}

/** 빈 표의 안내 줄. cols는 표의 칸 수 */
export function AdminEmptyRow({ cols, children }: { cols: number; children: ReactNode }) {
  return (
    <tr>
      <AdminTd tone="muted" colSpan={cols} className="text-center">
        {children}
      </AdminTd>
    </tr>
  );
}

/** selected: 고른 줄·진행 중 시즌 줄 바탕 */
export function AdminTr({ selected = false, className = "", ...props }: HTMLAttributes<HTMLTableRowElement> & { selected?: boolean }) {
  return <tr className={`${selected ? "bg-bg-brand-weak" : ""} ${className}`} {...props} />;
}

const tones = {
  default: "text-body-2-regular text-text-primary",
  strong: "text-body-2-bold text-text-primary",
  muted: "text-body-2-regular text-text-tertiary", // 값 없음 "-"
} as const;

export function AdminTd({ tone = "default", className = "", ...props }: TdHTMLAttributes<HTMLTableCellElement> & { tone?: keyof typeof tones }) {
  return <td className={`h-[54px] border-b border-border-default px-4 align-middle ${tones[tone]} ${className}`} {...props} />;
}
