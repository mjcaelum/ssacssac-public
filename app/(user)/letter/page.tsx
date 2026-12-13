// M-HM-05 싹싹레터 /letter?week=n (v1.6, 예전 /guide). 진행 중 시즌 씨앗이 없으면(getLetter → null) 홈으로.
import { redirect } from "next/navigation";
import { NavBar } from "@/components/user/NavBar";
import { pageShell } from "@/components/user/pageShell";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import { getLetter } from "@/lib/server/queries/letter";
import { LetterTabs } from "./LetterTabs";

export default async function LetterPage({ searchParams }: PageProps<"/letter">) {
  const [letter, { week }] = await Promise.all([getLetter(), searchParams]);
  if (!letter) redirect("/home");
  // 숫자 글자만 받는다. 빈 값·공백·배열은 Number()가 0으로 바꾸므로 거른다(QA CARE F7)
  const asked = typeof week === "string" && /^\d+$/.test(week) ? Number(week) : NaN;
  const initialWeek = asked >= 0 && asked <= SEASON_WEEKS ? asked : letter.currentWeek;
  return (
    <div className={pageShell.default}>
      <NavBar title="싹싹레터" />
      <LetterTabs guide={letter} initialWeek={initialWeek} />
    </div>
  );
}
