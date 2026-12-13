"use client";
// Figma A-ST-01 (2101:13275). 서비스 설정. 저장이 실패해도 입력은 그대로 둔다(defaultValue + onSubmit, 폼 reset 없음).
import type { FormEvent } from "react";
import { ActionNotices } from "./ActionNotices";
import { AdminButton } from "./AdminButton";
import { AdminCard, AdminField } from "./AdminCard";
import { AdminInput } from "./AdminInput";
import { phaseLabel } from "./season";
import { PageHeader } from "./PageHeader";
import { saveServiceSettings } from "./api";
import { SAVED, useAdminAction } from "./useAdminAction";
import type { ServiceSettings } from "@/types/contracts";

export function SettingsForm({ settings }: { settings: ServiceSettings }) {
  const { pending, error, done, setError, setDone, run } = useAdminAction();

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await run(
      () =>
        saveServiceSettings({
          contact: String(f.get("contact")).trim(),
          termsUrl: String(f.get("termsUrl")).trim(),
          privacyUrl: String(f.get("privacyUrl")).trim(),
          applyUrl: String(f.get("applyUrl")).trim(),
        }),
      { start: "done", done: SAVED },
    );
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-6">
      <PageHeader
        title="서비스 설정"
        description="시즌과 상관없이 앱 전체에 쓰는 값이에요"
        action={
          <>
            <AdminButton variant="secondary" type="reset" onClick={() => { setError(null); setDone(null); }}>
              취소
            </AdminButton>
            <AdminButton type="submit" disabled={pending}>
              저장
            </AdminButton>
          </>
        }
      />
      <ActionNotices error={error} done={done} />
      <div className="flex items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <AdminCard title="문의처와 정책 링크">
            <AdminField label="기본 문의처" htmlFor="contact" hint={`시즌 문의처가 없을 때 앱 설정의 "씨앗의 숲 문의하기"에 보여 줘요.`}>
              <AdminInput id="contact" name="contact" required defaultValue={settings.contact ?? ""} placeholder="전화번호 또는 이메일" />
            </AdminField>
            <AdminField label="이용약관 링크" htmlFor="termsUrl">
              <AdminInput id="termsUrl" name="termsUrl" type="url" required defaultValue={settings.termsUrl ?? ""} placeholder="https://…" />
            </AdminField>
            <AdminField label="개인정보 처리방침 링크" htmlFor="privacyUrl">
              <AdminInput id="privacyUrl" name="privacyUrl" type="url" required defaultValue={settings.privacyUrl ?? ""} placeholder="https://…" />
            </AdminField>
            <AdminField label="신청 링크" htmlFor="applyUrl" hint={`로그인 화면의 "씨앗의 숲 신청하기"가 여는 주소예요. 비우면 그 줄이 안 보여요.`}>
              <AdminInput id="applyUrl" name="applyUrl" type="url" defaultValue={settings.applyUrl ?? ""} placeholder="https://…" />
            </AdminField>
          </AdminCard>
        </div>
        <aside className="w-[360px] shrink-0">
          <AdminCard title="앱에서 보이는 곳" className="[&_dt]:text-label-medium [&_dt]:text-text-secondary [&_dd]:text-caption-1-regular [&_dd]:text-text-tertiary">
            <dl className="flex flex-col gap-4">
              <div className="flex flex-col gap-4">
                <dt>기본 문의처</dt>
                <dd>설정 &gt; 씨앗의 숲 문의하기 ({phaseLabel.active}인 시즌이 없거나 시즌 문의처가 비었을 때)</dd>
                <dt>약관 링크</dt>
                <dd>설정 &gt; 이용약관, 개인정보 처리방침</dd>
              </div>
            </dl>
          </AdminCard>
        </aside>
      </div>
    </form>
  );
}
