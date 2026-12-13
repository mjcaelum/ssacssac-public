// Figma Badge (2137:3802).
// Camera: 사진 오른쪽 아래에 붙여 사진 바꾸기 시트를 연다(s 24px 프로필·식물 수정, m 32px 식물 상세).
// New: 새 알림 빨간 점.
import type { ButtonHTMLAttributes } from "react";
import { IconCamera } from "@/components/icons";

export function CameraBadge({
  size = "m",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { size?: "s" | "m" }) {
  return (
    <button
      type="button"
      aria-label="사진 바꾸기"
      className={`inline-flex items-center justify-center rounded-full border border-border-default bg-bg-default text-icon-subtle ${
        size === "s" ? "size-6" : "size-8"
      } ${className}`}
      {...props}
    >
      <IconCamera className={size === "s" ? "size-3.5" : "size-[18px]"} />
    </button>
  );
}

export function NewDot({ className = "" }: { className?: string }) {
  return <span className={`block size-1.5 rounded-full bg-primitive-red-500 ${className}`} />;
}
