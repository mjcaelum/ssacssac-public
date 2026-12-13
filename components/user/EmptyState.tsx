// 빈 상태 묶음(MY 2100:14270, 검색 결과 없음 2100:14377, 알림 2100:14320): 그림 88px · 제목 · 설명 · (버튼).
// 그림은 기본이 씨앗 박사(빈 화면 상황, DOCTOR 2026-12-09). 빈 목록이 아닌 안내(모임 개수 제한 등)는 icon으로 Icon3D를 그대로 쓴다.
import Image from "next/image";
import type { ReactNode } from "react";
import { SeedDoctor } from "./SeedDoctor";

export function EmptyState({ icon, title, body, children }: { icon?: string; title: string; body: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-10 text-center">
      {icon ? <Image src={`/assets/icon3d/${icon}.png`} alt="" width={88} height={88} /> : <SeedDoctor situation="empty" height={88} alt="" />}
      <p className="text-title-3 break-keep text-text-primary">{title}</p>
      <p className="text-body-2-regular break-keep text-text-secondary">{body}</p>
      {children && <div className="pt-2">{children}</div>}
    </div>
  );
}
