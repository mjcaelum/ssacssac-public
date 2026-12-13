// Figma Admin/Badge (114:11860). neutral 기본, danger 경고, success 완료·정상, warning 대기.
import type { ReactNode } from "react";

const tones = {
  neutral: "bg-bg-subtle text-text-secondary",
  danger: "bg-bg-danger-weak text-text-danger",
  success: "bg-bg-brand-weak text-text-brand",
  warning: "bg-bg-warning-weak text-primitive-orange-700",
} as const;

export function AdminBadge({ tone = "neutral", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex whitespace-nowrap rounded-sm px-2 py-[3px] text-caption-1-medium ${tones[tone]}`}>{children}</span>;
}
