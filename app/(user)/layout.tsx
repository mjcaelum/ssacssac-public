import { Suspense, type ReactNode } from "react";
import { Coachmark } from "@/components/user/Coachmark";
import { MissionGuide } from "@/components/user/MissionGuide";
import { PushRegistrar } from "@/components/user/PushRegistrar";

export default function UserLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <PushRegistrar />
      {/* 첫 미션: 화면을 옮겨 다녀도 남아 있어야 해서 사용자 레이아웃에 하나씩 둔다 */}
      <Suspense>
        <Coachmark />
      </Suspense>
      <MissionGuide />
    </>
  );
}
