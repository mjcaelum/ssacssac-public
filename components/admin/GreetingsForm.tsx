"use client";
// A-CT-02 싹싹레터 "0주 · 키우는 환경" 탭의 씨앗 박사 인사. 0주 인사와 "글이 아직 없는 주차 안내" 인사는 시즌 단위, 비우면 기본 문구.
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import type { SeasonWeeks } from "@/types/contracts";
import { ActionNotices } from "./ActionNotices";
import { adminButtonClass } from "./AdminButton";
import { ADMIN_CARD_CLASS } from "./AdminCard";
import { GreetingField } from "./GreetingField";
import { saveLetterGreetings } from "./api";
import { SAVED, useAdminAction } from "./useAdminAction";

export function GreetingsForm({ seasonId, data }: { seasonId: string; data: SeasonWeeks }) {
  const router = useRouter();
  const [env, setEnv] = useState(data.greetings.env ?? "");
  const [empty, setEmpty] = useState(data.greetings.empty ?? "");
  const { pending, error, done, run } = useAdminAction();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return;
    const nextEnv = env.trim();
    const nextEmpty = empty.trim();
    const res = await run(() => saveLetterGreetings(seasonId, { env: nextEnv || null, empty: nextEmpty || null }), { start: "done", done: SAVED });
    if (!res) return;
    setEnv(nextEnv);
    setEmpty(nextEmpty);
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className={ADMIN_CARD_CLASS}>
      <h2 className="text-title-3 text-text-primary">씨앗 박사 인사</h2>
      <ActionNotices error={error} done={done} />
      <GreetingField id="gr-env" label="0주 · 키우는 환경" value={env} onChange={(e) => setEnv(e.target.value)} placeholder={data.greetingDefaults.env} extra="비워 두면 기본 문구가 나와요" />
      <GreetingField id="gr-empty" label="글이 아직 없는 주차" value={empty} onChange={(e) => setEmpty(e.target.value)} placeholder={data.greetingDefaults.empty} extra="비워 두면 기본 문구가 나와요. 싹싹레터 글이 없는 주차에 보여요" />
      <div>
        <button type="submit" disabled={pending} className={adminButtonClass("primary", "m")}>
          저장
        </button>
      </div>
    </form>
  );
}
