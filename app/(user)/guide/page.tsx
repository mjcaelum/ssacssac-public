// 예전 씨앗 가이드 주소 → 싹싹레터(v1.6, 03-structure 라우트 표)
import { redirect } from "next/navigation";

export default async function GuideRedirect({ searchParams }: PageProps<"/guide">) {
  const { week } = await searchParams;
  redirect(typeof week === "string" ? `/letter?week=${encodeURIComponent(week)}` : "/letter");
}
