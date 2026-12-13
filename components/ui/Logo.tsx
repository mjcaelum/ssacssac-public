// Figma Logo (7:2608). 글자 20px Bold, 자간 -0.6px (텍스트 스타일에 연결되지 않은 로고 글자).
// 운영자 옆 메뉴에서 쓴다. 로그인 첫 화면(M-LG-01)은 글자 로고 LogoWordmark를 쓴다(2026-12-11).
import { LogoMark } from "@/components/icons";

export function Logo() {
  return (
    <span className="inline-flex items-center gap-1">
      <LogoMark className="size-6" />
      <span className="text-[20px] leading-none font-bold tracking-[-0.6px] text-text-primary">싹싹</span>
    </span>
  );
}
