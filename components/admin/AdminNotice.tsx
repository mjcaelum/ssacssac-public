// 표·폼 위 한 줄 안내. brand: 연두 바탕 줄(A-SS-01 안내, A-AP-01 업로드 결과), danger: 폼 오류 줄(A-LG-01 오류).
import type { ReactNode } from "react";
import { IconCheck, IconInfo } from "@/components/icons";

export function AdminNotice({ tone = "brand", icon = "info", children, action }: { tone?: "brand" | "danger" | "plain"; icon?: "info" | "check"; children: ReactNode; action?: ReactNode }) {
  const Icon = icon === "check" ? IconCheck : IconInfo;
  if (tone === "danger") {
    return (
      <p role="alert" className="flex items-center gap-1.5 text-caption-1-medium text-text-danger">
        <IconInfo className="size-4 shrink-0" aria-hidden />
        {children}
      </p>
    );
  }
  if (tone === "plain") {
    return (
      <p className="flex items-center gap-1.5 text-caption-1-regular text-text-tertiary">
        <IconInfo className="size-4 shrink-0" aria-hidden />
        {children}
      </p>
    );
  }
  return (
    <div role="status" className="flex items-center gap-2 rounded-card bg-bg-brand-weak px-4 py-3 text-body-2-medium text-text-brand">
      <Icon className="size-[18px] shrink-0" aria-hidden />
      <p className="min-w-0 flex-1">{children}</p>
      {action}
    </div>
  );
}
