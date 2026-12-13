"use client";
// 밑줄 탭(Tab/Underline) 줄. 칸을 누르면 주소의 ?tab=을 바꾼다(뒤로 가기에 쌓지 않음). 소모임 탭·MY 탭이 쓴다.
import { useRouter } from "next/navigation";
import { TabUnderline } from "@/components/ui/TabUnderline";

export function RouteTabs({ label, tabs }: { label: string; tabs: { label: string; href: string; selected: boolean }[] }) {
  const router = useRouter();
  return (
    <div role="tablist" aria-label={label} className="flex px-gutter-card">
      {tabs.map((t) => (
        <TabUnderline key={t.href} selected={t.selected} onClick={() => router.replace(t.href, { scroll: false })}>
          {t.label}
        </TabUnderline>
      ))}
    </div>
  );
}
