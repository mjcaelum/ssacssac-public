// Figma Tag (7:2846). brand: 진행 중 시즌 태그, grey: 지난 시즌, accent, solid: "N주차".
import type { ReactNode } from "react";

const tones = {
  brand: "bg-bg-brand-weak text-text-brand",
  grey: "bg-bg-subtle text-text-secondary",
  accent: "bg-bg-accent-weak text-text-brand",
  solid: "bg-bg-brand text-text-on-brand",
} as const;

export function Tag({ tone = "brand", children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 whitespace-nowrap rounded-xs px-2 lift-py-[3px] text-caption-2-medium ${tones[tone]}`}>
      {children}
    </span>
  );
}
