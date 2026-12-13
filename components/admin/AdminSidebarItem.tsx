// Figma Admin/Sidebar Item (114:11911). 현재 화면은 Active.
import Link from "next/link";
import type { ReactNode } from "react";

export function AdminSidebarItem({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block w-full rounded-md px-3 py-[11px] text-body-2-medium whitespace-nowrap ${active ? "bg-bg-brand-weak font-bold text-text-brand" : "text-text-secondary"}`}
    >
      {children}
    </Link>
  );
}
