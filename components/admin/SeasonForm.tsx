"use client";
// Figma A-SS-02 (2017:4776). 시즌 설정 · 새 시즌. 입력은 state에 들고 있어 저장이 실패해도 지워지지 않는다.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { nextSeasonText } from "@/components/user/postText";
import { SEASON_WEEKS } from "@/lib/domain/constants";
import { seasonEndDate } from "@/lib/domain/season";
import { seasonInputSchema } from "@/lib/domain/schemas";
import { AdminButton, adminButtonClass } from "./AdminButton";
import { AdminCard, AdminField } from "./AdminCard";
import { AdminInput } from "./AdminInput";
import { AdminNotice } from "./AdminNotice";
import { AdminSegment } from "./AdminSegment";
import { AdminSegmentItem } from "./AdminSegmentItem";
import { AdminSelect } from "./AdminSelect";
import { PageHeader } from "./PageHeader";
import { saveSeason } from "./api";
import { dotDate } from "./format";
import { useAdminAction } from "./useAdminAction";
import type { SeasonForm as SeasonFormData } from "@/types/contracts";

export function SeasonForm({ data }: { data: SeasonFormData }) {
  const router = useRouter();
  const { season, copySources, speciesOptions } = data;
  const sources = copySources.filter((c) => c.id !== season?.id);
  const latest = sources.find((c) => c.careCount + c.guideCount > 0) ?? sources[0]; // 복사할 내용이 있는 가장 최근 시즌
  const [v, setV] = useState({
    number: String(season?.number ?? (copySources[0]?.number ?? 0) + 1),
    startDate: season?.startDate ?? "",
    speciesId: season?.speciesId ?? "",
    recruitStart: season?.recruitStart ?? "",
    recruitEnd: season?.recruitEnd ?? "",
    applyUrl: season?.applyUrl ?? "",
    contact: season?.contact ?? "",
  });
  const [copy, setCopy] = useState(!season && !!latest && latest.careCount + latest.guideCount > 0);
  const { pending, error, run } = useAdminAction();
  const set = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((p) => ({ ...p, [k]: e.target.value }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const res = await run(
      () =>
        saveSeason(
          { ...v, number: Number(v.number), contact: v.contact.trim() || null },
          { id: season?.id, copyFromSeasonId: copy && latest ? latest.id : undefined },
        ),
      { start: "error" },
    );
    if (res) router.push("/admin/seasons");
  }

  // 날짜 순서 문구는 서버 saveSeason과 같은 seasonInputSchema에서 가져온다. 다른 칸은 아직 비어 있어도 검사되게 채워 넣는다.
  const dateIssues = seasonInputSchema
    .safeParse({ ...v, number: 1, speciesId: "00000000-0000-4000-8000-000000000000", applyUrl: "https://example.com", contact: null })
    .error?.issues.filter((i) => i.code === "custom");
  // 문구가 비교하는 두 날짜가 모두 채워졌을 때만 보인다(빈 문자열 비교로 생기는 거짓 문구 방지).
  const startIssue = v.recruitStart && v.startDate ? dateIssues?.find((i) => i.path[0] === "recruitStart")?.message : undefined;
  const endIssue = v.recruitStart && v.recruitEnd ? dateIssues?.find((i) => i.path[0] === "recruitEnd")?.message : undefined;

  const end = v.startDate ? dotDate(seasonEndDate(v.startDate)) : null;
  return (
    <form id="season-form" onSubmit={onSubmit} className="flex flex-col gap-6">
      <PageHeader
        title={season ? "시즌 설정" : "새 시즌 만들기"}
        description={`${v.number}기`}
        action={
          <>
            <Link href="/admin/seasons" className={adminButtonClass("secondary", "m")}>
              취소
            </Link>
            <AdminButton type="submit" disabled={pending}>
              저장
            </AdminButton>
          </>
        }
      />
      {error && <AdminNotice tone="danger">{error}</AdminNotice>}
      <div className="flex items-start gap-5">
        <div className="flex min-w-0 flex-1 flex-col gap-5">
          <AdminCard title="기본 정보">
            <AdminField label="시즌 이름" htmlFor="number">
              <AdminInput id="number" type="number" min={1} step={1} required value={v.number} onChange={set("number")} />
            </AdminField>
            <AdminField
              label="시작일 (1주차)"
              htmlFor="startDate"
              hint={`1주차는 "씨앗 받고 심기" 주간이에요. ${end ? `끝나는 날(${SEASON_WEEKS}주차)은 ${end}으로 자동 계산돼요.` : `시작일을 고르면 끝나는 날(${SEASON_WEEKS}주차)이 자동 계산돼요.`}${season ? " 시작일을 바꾸면 이미 올라온 글의 주차도 함께 바뀌어요." : ""}`}
            >
              <AdminInput id="startDate" type="date" required value={v.startDate} onChange={set("startDate")} />
            </AdminField>
            <AdminField label="씨앗 종류" htmlFor="speciesId">
              <AdminSelect id="speciesId" required value={v.speciesId} onChange={set("speciesId")}>
                <option value="" disabled>
                  씨앗 종류를 골라 주세요
                </option>
                {speciesOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}
                  </option>
                ))}
              </AdminSelect>
            </AdminField>
          </AdminCard>
          <AdminCard title="신청 안내와 문의처">
            <AdminField label="모집 기간" htmlFor="recruitStart">
              <div className="flex items-center gap-2">
                <AdminInput id="recruitStart" type="date" required max={v.startDate || undefined} aria-invalid={!!startIssue} value={v.recruitStart} onChange={set("recruitStart")} aria-label="모집 시작일" />
                <span aria-hidden className="text-text-tertiary">
                  ~
                </span>
                <AdminInput type="date" required min={v.recruitStart || undefined} aria-invalid={!!endIssue} value={v.recruitEnd} onChange={set("recruitEnd")} aria-label="모집 마감일" />
              </div>
              {(startIssue || endIssue) && (
                <p role="alert" className="text-caption-1-regular text-text-danger">
                  {startIssue ?? endIssue}
                </p>
              )}
            </AdminField>
            <AdminField label="신청 안내 링크" htmlFor="applyUrl">
              <AdminInput id="applyUrl" type="url" required placeholder="https://forms.gle/…" value={v.applyUrl} onChange={set("applyUrl")} />
            </AdminField>
            <AdminField label="문의처" htmlFor="contact" hint="배송이 늦을 때 참여자에게 보여 주는 연락처예요.">
              <AdminInput id="contact" placeholder="전화번호 또는 이메일" value={v.contact} onChange={set("contact")} />
            </AdminField>
          </AdminCard>
        </div>
        <div className="flex w-[360px] shrink-0 flex-col gap-5">
          {!season && (
            <AdminCard title="이전 시즌에서 복사">
              {latest ? (
                <>
                  <AdminField label="복사" labelWidth="w-[60px]">
                    <AdminSegment label="복사">
                      <AdminSegmentItem active={!copy} onClick={() => setCopy(false)}>
                        안 함
                      </AdminSegmentItem>
                      <AdminSegmentItem active={copy} onClick={() => setCopy(true)}>
                        {latest.number}기에서
                      </AdminSegmentItem>
                    </AdminSegment>
                  </AdminField>
                  <AdminField label="항목" labelWidth="w-[60px]">
                    <p className="pt-[11px] text-body-2-medium text-text-primary">
                      {copy ? (
                        <>
                          이번 주 돌봄 {latest.careCount}개
                          <br />
                          싹싹레터 {latest.guideCount}주
                        </>
                      ) : (
                        "비어 있는 상태로 시작해요"
                      )}
                    </p>
                  </AdminField>
                </>
              ) : (
                <p className="text-body-2-regular text-text-tertiary">복사할 이전 시즌이 없어요.</p>
              )}
            </AdminCard>
          )}
          <AdminCard title="안내 카드 미리보기">
            <p className="-mt-3 text-label-medium text-text-tertiary">시즌 사이 홈 배너 안내</p>
            <div className="flex flex-col gap-1 rounded-card bg-bg-brand-weak p-4">
              {/* 사용자 홈 HomeNotice의 다음 시즌 안내와 같은 문구(nextSeasonText). 제목 줄은 시즌 번호 입력 중 빈 값·앞자리 0이 그대로 보이게 직접 적는다 */}
              <p className="text-body-1-bold text-text-primary">씨앗의 숲 {v.number}기 · 다음 시즌 안내</p>
              <p className="text-caption-1-regular text-text-secondary">
                {v.recruitStart ? nextSeasonText(Number(v.number), v.recruitStart).sub : "모집 시작일을 입력하면 보여요"}
              </p>
            </div>
          </AdminCard>
        </div>
      </div>
    </form>
  );
}
