"use client";
// A-CT-02 싹싹레터 "주차별 팁"의 오른쪽 수정 카드. 저장이 실패해도 입력은 그대로 둔다(제어 입력 + onSubmit).
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { GUIDE_BODY_MAX, GUIDE_TITLE_MAX, GUIDE_TODO_MAX, GUIDE_TODOS_MAX } from "@/lib/domain/constants";
import type { SeasonWeekRow } from "@/types/contracts";
import { ActionNotices } from "./ActionNotices";
import { AdminField } from "./AdminCard";
import { AdminCount, AdminInput, AdminTextarea } from "./AdminInput";
import { GreetingField } from "./GreetingField";
import { saveGuideWeek } from "./api";
import { SAVED, useAdminAction } from "./useAdminAction";

/** formId: 머리글의 저장 단추가 이 폼을 가리키는 id */
export function GuideForm({ formId, seasonId, row, greetingDefault }: { formId: string; seasonId: string; row: SeasonWeekRow; greetingDefault: string }) {
  const router = useRouter();
  const [greeting, setGreeting] = useState(row.greeting ?? "");
  const [title, setTitle] = useState(row.guideTitle ?? "");
  const [body, setBody] = useState(row.guideBody ?? "");
  const [todos, setTodos] = useState<string[]>(() => Array.from({ length: GUIDE_TODOS_MAX }, (_, i) => row.guideTodos[i] ?? ""));
  const { pending, error, done, run } = useAdminAction();

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending) return; // 저장 단추가 머리글에 있어 disabled 대신 여기서 막는다
    const nextGreeting = greeting.trim();
    const res = await run(() => saveGuideWeek(seasonId, row.week, { title, body, todos, greeting: nextGreeting || null }), { start: "done", done: SAVED });
    if (!res) return;
    setGreeting(nextGreeting);
    router.refresh();
  }

  return (
    <form id={formId} onSubmit={onSubmit} className="flex min-w-0 flex-1 flex-col gap-4 rounded-card border border-border-default bg-bg-default p-6">
      <h2 className="text-title-3 text-text-primary">{row.week}주차 팁</h2>
      <ActionNotices error={error} done={done} />
      <GreetingField id="gd-greeting" label="씨앗 박사 인사" value={greeting} onChange={(e) => setGreeting(e.target.value)} placeholder={greetingDefault} extra="비워 두면 기본 문구가 나와요. 이 주차에 글이 없으면 '글이 아직 없는 주차' 인사가 대신 나와요" />
      <AdminField label="제목" htmlFor="gd-title" hint={`${title.length} / ${GUIDE_TITLE_MAX}자`}>
        <AdminInput id="gd-title" maxLength={GUIDE_TITLE_MAX} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="예: 본잎이 나기 시작해요" />
      </AdminField>
      <AdminField label="내용" htmlFor="gd-body">
        <AdminTextarea id="gd-body" maxLength={GUIDE_BODY_MAX} value={body} onChange={(e) => setBody(e.target.value)} />
        <p className="text-right text-caption-1-regular text-text-tertiary">
          <AdminCount n={body.length} max={GUIDE_BODY_MAX} />
        </p>
      </AdminField>
      <AdminField label="이번 주 할 일">
        <div className="flex flex-col gap-1.5">
          {todos.map((t, i) => (
            <AdminInput key={i} aria-label={`이번 주 할 일 ${i + 1}`} maxLength={GUIDE_TODO_MAX} value={t} onChange={(e) => setTodos(todos.map((x, j) => (j === i ? e.target.value : x)))} />
          ))}
        </div>
        <p className="text-caption-1-regular text-text-tertiary">최대 {GUIDE_TODOS_MAX}줄 · 줄마다 {GUIDE_TODO_MAX}자. 싹싹레터의 &quot;이번 주 할 일&quot;에 체크 목록으로 보여요</p>
      </AdminField>
    </form>
  );
}
