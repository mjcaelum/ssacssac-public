"use client";
// A-EV-01 환경활동의 오른쪽 수정 카드. 저장하면 주소가 /admin/activities/[id]로 바뀐다.
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Toggle } from "@/components/ui/Toggle";
import { ACTIVITY_IMAGE_MIN_WIDTH, ACTIVITY_IMAGE_RATIO, ACTIVITY_IMAGE_RATIO_GAP, ACTIVITY_INTRO_MAX, ACTIVITY_PLACE_MAX, ACTIVITY_TIME_MAX, ACTIVITY_TITLE_MAX } from "@/lib/domain/constants";
import { activityInputSchema } from "@/lib/domain/schemas";
import { ActivityThumb } from "./ActivityThumb";
import { AdminButton } from "./AdminButton";
import { ADMIN_CARD_TIGHT_CLASS, AdminField } from "./AdminCard";
import { AdminConfirmDialog } from "./AdminConfirmDialog";
import { AdminInput, AdminTextarea } from "./AdminInput";
import { AdminNotice } from "./AdminNotice";
import { deleteActivity, saveActivity } from "./api";
import { IMAGE_FILE_BUTTON_CLASS, useImageField } from "./image-upload";
import { SAVED, useAdminAction } from "./useAdminAction";
import type { ActivityForm, ActivityInput } from "@/types/contracts";

const FIELD_LABEL: Record<string, string> = {
  title: `활동 이름(1~${ACTIVITY_TITLE_MAX}자)`,
  intro: `소개(${ACTIVITY_INTRO_MAX}자까지)`,
  imagePath: "이미지",
  startsOn: "일시",
  timeLabel: `시간(${ACTIVITY_TIME_MAX}자까지)`,
  place: `장소(${ACTIVITY_PLACE_MAX}자까지)`,
  applyUrl: "신청 링크(https://로 시작)",
  recruitStart: "모집 시작일",
  recruitEnd: "모집 끝나는 날(시작일보다 빠를 수 없어요)",
  capacity: "정원(1명 이상의 숫자)",
};

// 가로 2:1(5% 오차), 가로 600px 이상 (설계서 10장). 값은 lib/domain/constants ACTIVITY_IMAGE_*
const sizeError = (w: number, h: number) =>
  w < ACTIVITY_IMAGE_MIN_WIDTH
    ? `이미지가 너무 작아요. 가로 ${ACTIVITY_IMAGE_MIN_WIDTH}px 이상으로 올려 주세요. (지금 ${w}×${h}px)`
    : Math.abs(w / h - ACTIVITY_IMAGE_RATIO) > ACTIVITY_IMAGE_RATIO_GAP
      ? `가로 ${ACTIVITY_IMAGE_RATIO}:1 이미지만 올릴 수 있어요. (지금 ${w}×${h}px)`
      : null;
const THUMB_H = 88; // 이미지 칸 높이. 너비는 THUMB_H × 비율(176)

/** formId: 머리글의 저장 단추가 이 폼을 가리키는 id */
export function ActivityEditor({ formId, row, groupCount }: { formId: string; row: ActivityForm | null; groupCount: number }) {
  const router = useRouter();
  const [visible, setVisible] = useState(row?.visible ?? true);
  const [problems, setProblems] = useState<string[]>([]);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  // 저장과 삭제가 pending을 같이 쓴다(저장 중에 삭제, 삭제 중에 저장이 안 눌리게)
  const { pending, error, done, setError, setDone, run } = useAdminAction();
  const { imagePath, preview, uploading, onFile } = useImageField("activity", { path: row?.imagePath ?? null, url: row?.imageUrl ?? null }, setError, sizeError);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || uploading) return;
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) ?? "").trim();
    const cap = text("capacity");
    const input: ActivityInput = {
      id: row?.id,
      title: text("title"),
      intro: text("intro"),
      imagePath,
      startsOn: text("startsOn") || null,
      timeLabel: text("timeLabel") || null,
      place: text("place") || null,
      applyUrl: text("applyUrl"),
      recruitStart: text("recruitStart"),
      recruitEnd: text("recruitEnd") || null,
      capacity: cap === "" ? null : Number(cap), // 비우면 정원 없음
      visible,
    };
    setDone(null);
    const parsed = activityInputSchema.safeParse(input);
    if (!parsed.success) {
      setError(null);
      return setProblems([...new Set(parsed.error.issues.map((i) => FIELD_LABEL[String(i.path[0])] ?? String(i.path[0])))]);
    }
    setProblems([]);
    const res = await run(() => saveActivity(input), { done: SAVED });
    if (!res) return;
    if (!row) router.replace(`/admin/activities/${res.id}`);
    router.refresh();
  }

  async function onDelete() {
    if (!row) return;
    const res = await run(() => deleteActivity(row.id), { onFail: setDeleteError });
    if (!res) return;
    setConfirmDelete(false);
    router.replace("/admin/activities");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <form id={formId} noValidate onSubmit={onSubmit} onChange={() => setDone(null)} className={ADMIN_CARD_TIGHT_CLASS}>
        <h2 className="text-title-3 text-text-primary">{row ? "활동 수정" : "새 활동"}</h2>
        {error && <AdminNotice tone="danger">{error}</AdminNotice>}
        {problems.length > 0 && (
          <AdminNotice tone="danger">
            <span className="flex flex-col gap-0.5">
              <span>저장하지 못했어요. 아래 항목을 고쳐 주세요.</span>
              {problems.map((p) => (
                <span key={p}>· {p}</span>
              ))}
            </span>
          </AdminNotice>
        )}
        {done && <AdminNotice icon="check">{done}</AdminNotice>}
        <AdminField label="이미지" hint={`가로 ${ACTIVITY_IMAGE_RATIO}:1, 최소 ${ACTIVITY_IMAGE_MIN_WIDTH}px`}>
          <div className="flex items-center gap-3">
            <div style={{ height: THUMB_H, width: THUMB_H * ACTIVITY_IMAGE_RATIO }} className="shrink-0 overflow-hidden rounded-xl [&>div]:size-full [&>div]:!w-full [&>div]:!h-full">
              <ActivityThumb src={preview} size={THUMB_H} />
            </div>
            <label className={IMAGE_FILE_BUTTON_CLASS}>
              {uploading ? "올리는 중…" : imagePath ? "이미지 바꾸기" : "이미지 올리기"}
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} disabled={uploading} className="sr-only" />
            </label>
          </div>
        </AdminField>
        <AdminField label="활동 이름" htmlFor="ev-title">
          <AdminInput id="ev-title" name="title" maxLength={ACTIVITY_TITLE_MAX} defaultValue={row?.title ?? ""} placeholder="한강 플로깅 함께해요" />
        </AdminField>
        <AdminField label="소개" htmlFor="ev-intro">
          <AdminTextarea id="ev-intro" name="intro" maxLength={ACTIVITY_INTRO_MAX} defaultValue={row?.intro ?? ""} placeholder="어떤 활동인지 알려 주세요" />
        </AdminField>
        <AdminField label="일시" htmlFor="ev-date" hint="날짜를 비우면 상시 활동이에요">
          <div className="flex items-center gap-2">
            <AdminInput id="ev-date" name="startsOn" type="date" defaultValue={row?.startsOn ?? ""} aria-label="활동 날짜" />
            <AdminInput name="timeLabel" maxLength={ACTIVITY_TIME_MAX} defaultValue={row?.timeLabel ?? ""} placeholder="10:00 ~ 12:00" aria-label="활동 시간" />
          </div>
        </AdminField>
        <AdminField label="장소" htmlFor="ev-place">
          <AdminInput id="ev-place" name="place" maxLength={ACTIVITY_PLACE_MAX} defaultValue={row?.place ?? ""} placeholder="망원한강공원 망원나들목" />
        </AdminField>
        <AdminField label="신청 링크" htmlFor="ev-url" hint="https://로 시작해요 (서울환경연합 신청 폼)">
          <AdminInput id="ev-url" name="applyUrl" type="url" defaultValue={row?.applyUrl ?? ""} placeholder="https://forms.gle/..." />
        </AdminField>
        <AdminField label="모집 기간" htmlFor="ev-rs" hint="끝나는 날을 비우면 상시 모집이에요">
          <div className="flex items-center gap-2">
            <AdminInput id="ev-rs" name="recruitStart" type="date" defaultValue={row?.recruitStart ?? ""} aria-label="모집 시작일" />
            <span className="text-text-tertiary">~</span>
            <AdminInput name="recruitEnd" type="date" defaultValue={row?.recruitEnd ?? ""} aria-label="모집 끝나는 날" />
          </div>
        </AdminField>
        <AdminField label="정원(선택)" htmlFor="ev-cap" hint="비우면 정원 없음. 소모임 화면에는 숫자만 보여요">
          <AdminInput id="ev-cap" name="capacity" type="number" min={1} step={1} defaultValue={row?.capacity ?? ""} placeholder="20" />
        </AdminField>
        <AdminField label="노출">
          <div className="flex items-center gap-2.5 pt-0.5">
            <Toggle checked={visible} onCheckedChange={setVisible} aria-labelledby="ev-visible" />
            <span id="ev-visible" className="text-body-2-medium text-text-primary">
              모임장이 고를 수 있게 목록에 보여 주기
            </span>
          </div>
        </AdminField>
      </form>
      {row && (
        <>
          <AdminNotice tone="plain">지금 {groupCount}개 모임이 이 활동을 보여 주고 있어요. 삭제하거나 모집이 끝나면 모임 화면에서 자동으로 내려가요.</AdminNotice>
          <div>
            <AdminButton
              variant="dangerOutline"
              size="s"
              onClick={() => {
                setDeleteError(null);
                setConfirmDelete(true);
              }}
            >
              활동 삭제
            </AdminButton>
          </div>
        </>
      )}
      <AdminConfirmDialog
        open={confirmDelete}
        onClose={() => !pending && setConfirmDelete(false)}
        onCancel={() => setConfirmDelete(false)}
        title="활동을 삭제할까요?"
        error={deleteError}
        pending={pending}
        confirmLabel="삭제하기"
        onConfirm={onDelete}
      >
        <p className="text-body-2-regular text-text-secondary">
          &quot;{row?.title}&quot; 활동과 참여 신청 기록이 사라지고, 되돌릴 수 없어요. 잠시 감추려면 &quot;목록에 보여 주기&quot;를 끄세요.
        </p>
      </AdminConfirmDialog>
    </div>
  );
}
