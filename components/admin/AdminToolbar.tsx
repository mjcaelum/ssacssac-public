import type { ReactNode } from "react";
import { AdminSearch } from "./AdminSearch";

/** 표 위 한 줄: 왼쪽 세그먼트(children) + 오른쪽 검색. hidden은 검색해도 지금 탭·필터가 유지되게 하는 숨은 칸(값이 있는 것만 그린다). */
export function AdminToolbar({ action, hidden, q, placeholder, ariaLabel, children }: { action: string; hidden?: Record<string, string | null | undefined>; q: string; placeholder: string; ariaLabel: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      {children}
      <form action={action} className="ml-auto">
        {Object.entries(hidden ?? {}).map(([name, value]) => value ? <input key={name} type="hidden" name={name} value={value} /> : null)}
        <AdminSearch name="q" defaultValue={q} placeholder={placeholder} aria-label={ariaLabel} />
      </form>
    </div>
  );
}
