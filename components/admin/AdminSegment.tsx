// Figma 세그먼트 묶음(2017:4896): 연한 회색 바탕 + 안쪽 여백 4. 안에 AdminSegmentItem을 넣는다.
import type { ReactNode } from "react";

export function AdminSegment({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="group" aria-label={label} className="inline-flex gap-1 rounded-xl bg-bg-subtle p-1">
      {children}
    </div>
  );
}
