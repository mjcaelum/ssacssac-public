// M-LG-04 신청 정보 입력 (Figma 이름 2192:3881, 전화번호 2192:3918, 동의 시트 2192:3959, 못 찾음 2192:4032, 이미 연결 2192:4079).
// 로그인 직후(콜백이 보냄) 또는 설정 > 계정 > 씨앗의 숲 신청(?from=settings)에서 연다.
import { redirect } from "next/navigation";
import { getApplicantInfo } from "@/lib/server/queries/welcome";
import { ApplicantForm } from "./ApplicantForm";

export default async function ApplicantPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [info, { from }] = await Promise.all([getApplicantInfo(), searchParams]);
  const fromSettings = from === "settings";
  // 로그인 직후인데 이미 연결돼 있으면 입력할 것이 없다
  if (!fromSettings && info.status === "linked") redirect("/welcome/application");
  return <ApplicantForm info={info} fromSettings={fromSettings} />;
}
