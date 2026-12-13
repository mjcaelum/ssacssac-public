// 커버 사진 오른쪽 위 "사진 바꾸기" 칩(모임 만들기 M-C-05, 모임 정보 수정 M-C-06). children = 숨긴 파일 input.
import type { ReactNode } from "react";

export function CoverChangeLabel({ children }: { children: ReactNode }) {
  return (
    <label className="absolute top-2.5 right-2.5 cursor-pointer rounded-full bg-text-primary/55 px-2.5 lift-py-1 text-caption-1-medium text-text-on-brand">
      사진 바꾸기
      {children}
    </label>
  );
}
