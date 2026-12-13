// Figma Admin/Button (114:11847). Medium 42px·Small 32px(테두리 있는 변형은 +2px). Figma처럼 padding으로 높이를 정한다. 아이콘 변형은 쓰는 화면이 생길 때 더한다.
import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary: "bg-bg-brand text-text-on-brand",
  secondary: "border border-border-default bg-bg-default text-text-primary",
  dangerOutline: "border border-border-default bg-bg-default text-text-danger",
  danger: "bg-primitive-red-500 text-text-on-brand",
  soft: "bg-bg-brand-weak text-text-brand",
} as const;

const sizes = {
  m: "px-4 py-2.5 text-body-2-bold",
  s: "px-3 py-1.5 text-label-medium",
} as const;

type AdminButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
};

/** <Link>·<label> 등 버튼처럼 보여야 하는 요소에 쓴다. */
export function adminButtonClass(variant: keyof typeof variants = "primary", size: keyof typeof sizes = "m", className = "") {
  return `inline-flex shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`;
}

export function AdminButton({ variant = "primary", size = "m", className = "", type = "button", ...props }: AdminButtonProps) {
  return <button type={type} className={adminButtonClass(variant, size, className)} {...props} />;
}
