// 사용자 화면에서 notFound()가 불렸을 때(남의 식물·없는 글·주소 형식이 틀린 id 등, E6 2026-12-09).
// error.tsx와 같은 틀: 씨앗 박사(오류 상황) + 문구 + 홈으로. 라우트 그룹 (user)도 한 구간이라 이 파일이 그 아래 모든 페이지의 notFound()를 받는다.
// 어느 경로에도 맞지 않는 주소(예: /없는-주소)는 루트 app/not-found.tsx 몫이라 여기로 오지 않는다(운영자 쪽과 같이 쓰므로 두지 않음, notes).
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { SeedDoctor } from "@/components/user/SeedDoctor";

export default function UserNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-app flex-col items-center justify-center gap-4 px-gutter text-center">
      <SeedDoctor situation="error" height={120} alt="" />
      <h1 className="text-body-1-bold text-text-primary">찾을 수 없는 화면이에요</h1>
      <p className="text-body-2-regular text-text-secondary">주소가 바뀌었거나 지워진 것 같아요.</p>
      <Link href="/home" replace className={`inline-flex ${buttonClass("primary", "m")}`}>
        홈으로
      </Link>
    </main>
  );
}
