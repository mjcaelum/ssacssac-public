// Figma Button (7:2832). Google 변형은 쓰지 않는다(카카오 로그인만). 폭은 쓰는 곳에서 className으로 정한다.
// disabled 모양은 시안에 없어 grey/200 + text/tertiary로 둔다(회색 화면에서도 보이게, 시안 미확인).
import type { ButtonHTMLAttributes } from "react";
import { KakaoSymbol } from "@/components/icons";

type Variant = "primary" | "secondary" | "neutral" | "kakao" | "dark" | "destructive";
type Size = "l" | "m" | "s";

const variants: Record<Variant, string> = {
  primary: "bg-bg-button text-text-on-brand",
  secondary: "bg-bg-brand-weak text-text-brand",
  neutral: "bg-bg-subtle text-text-secondary",
  kakao: "bg-primitive-brand-kakao text-primitive-brand-kakao-label",
  dark: "bg-primitive-grey-900 text-text-on-brand",
  destructive: "bg-primitive-red-500 text-text-on-brand",
};

const sizes: Record<Size, string> = {
  l: "h-14 px-5 rounded-lg text-body-1-bold",
  m: "h-11 px-5 rounded-md text-body-2-bold",
  s: "h-[34px] px-3.5 rounded-sm text-label-bold",
};

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size };

// Button 모양 클래스(display 제외). <Link>를 버튼 모양으로 쓸 때도 이것을 쓰고 flex/inline-flex는 쓰는 곳에서 붙인다.
// Button 크기·둥글기·색을 바꾸면 Link 버튼도 같이 바뀐다.
// lift-h: Noto Sans KR 글자가 줄 상자 중앙보다 아래에 놓여서 글자를 가운데로 올린다(globals.css --text-lift, 높이는 그대로).
export function buttonClass(variant: Variant = "primary", size: Size = "l") {
  return `items-center justify-center gap-2 lift-h whitespace-nowrap ${variants[variant]} ${sizes[size]} disabled:bg-primitive-grey-200 disabled:text-text-tertiary`;
}

export function Button({ variant = "primary", size = "l", className = "", type = "button", children, ...props }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex ${buttonClass(variant, size)} ${className}`}
      {...props}
    >
      {variant === "kakao" && <KakaoSymbol className="size-5 shrink-0" />}
      {children}
    </button>
  );
}
