// Figma Button/Reaction (2137:3852). 게시물 상세의 응원(토글)·댓글 버튼.
// 시안 컴포넌트에는 응원 누른 모양(연한 초록, 채운 하트)만 있다(T3-04에서 2066:9986·2137:3852 확인).
// 안 누른 모양은 회색 바탕 + 빈 하트로 둔다(시안 없음, 누른 모양과 바로 구분되게).
import type { ButtonHTMLAttributes } from "react";
import { IconComment, IconHeart } from "@/components/icons";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "type"> &
  ({ kind: "cheer"; pressed: boolean } | { kind: "comment"; pressed?: never });

// 하트·말풍선은 그림의 무게가 위쪽에 있어 글자보다 떠 보인다: 아이콘만 1px 내려 글자와 가운데를 맞춘다
const icon = "size-[18px] translate-y-px";

export function ButtonReaction({ kind, pressed, children, className = "", ...props }: Props) {
  if (kind === "comment") {
    return (
      <button
        type="button"
        className={`inline-flex items-center gap-1.5 px-1 lift-py-2 text-label-medium text-text-secondary ${className}`}
        {...props}
      >
        <IconComment className={icon} />
        {children}
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={pressed}
      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 lift-py-2 text-label-bold ${
        pressed ? "bg-bg-brand-weak text-text-brand" : "bg-bg-subtle text-text-secondary"
      } ${className}`}
      {...props}
    >
      <IconHeart className={`${icon} ${pressed ? "text-icon-brand" : "text-icon-default"}`} fill={pressed ? "currentColor" : "none"} />
      {children}
    </button>
  );
}
