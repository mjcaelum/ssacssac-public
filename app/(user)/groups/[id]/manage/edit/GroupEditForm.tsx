"use client";
// M-C-06 정보 수정 폼(2487:20589): 커버 사진(필수) · 함께 키우는 식물(바꿀 수 없음) · 모임 이름 2~20 · 한 줄 소개 1~100 · 정원 − N명 +.
// 커버를 누르면 같은 사진으로 커버 사진 설정, "사진 바꾸기"는 새 사진 → 설정 → 완료하면 올린다(취소하면 사진도 그대로).
// updateGroup은 coverCrop을 보낸 값으로 덮어쓰므로 처음 값을 들고 있다가 그대로 또는 새 값으로 보낸다.
// 정원은 지금 멤버 수(최소 5)보다 작게 못 내린다(서버도 CAPACITY_TOO_SMALL). 바뀐 것이 없거나 맞지 않으면 "저장"이 흐리다.
import { useRouter } from "next/navigation";
import { useState } from "react";
import { IconCamera, IconPlus, IconSproutFill } from "@/components/icons";
import { CoverChangeLabel } from "@/components/user/CoverChangeLabel";
import { CoverCropEditor, coverPreviewH } from "@/components/user/CoverCropEditor";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { SAVE_FAILED_TEXT } from "@/components/user/uiText";
import { uploadPhoto } from "@/components/user/uploadPhoto";
import { GROUP_CAPACITY_MAX, GROUP_CAPACITY_MIN, GROUP_INTRO_MAX, GROUP_NAME_MAX, GROUP_NAME_MIN } from "@/lib/domain/constants";
import { chars } from "@/lib/domain/content";
import { updateGroup } from "@/lib/server/actions/group-manage";
import type { CoverCrop } from "@/types/contracts";

type Initial = { name: string; intro: string; capacity: number; coverPath: string; coverUrl: string; coverCrop: CoverCrop | null };
type Props = { id: string; speciesName: string; memberCount: number; initial: Initial };

function UnderlineInput({ label, value, max, onChange }: { label: string; value: string; max: number; onChange: (v: string) => void }) {
  return (
    <label className="flex flex-col gap-2.5">
      <span className="text-label-medium text-text-tertiary">{label}</span>
      <span className="flex items-center gap-2 border-b-2 border-border-brand pb-2">
        <input
          value={value}
          onChange={(e) => onChange(chars(e.target.value).slice(0, max).join(""))}
          enterKeyHint="next"
          className="min-w-0 flex-1 bg-transparent text-title-2 text-text-primary caret-bg-brand outline-none"
        />
        <span className="shrink-0 text-caption-1-regular text-text-tertiary">
          {chars(value).length}/{max}
        </span>
      </span>
    </label>
  );
}

export function GroupEditForm({ id, speciesName, memberCount, initial }: Props) {
  const router = useRouter();
  const [name, setName] = useState(initial.name);
  const [intro, setIntro] = useState(initial.intro);
  const [capacity, setCapacity] = useState(initial.capacity);
  const [cover, setCover] = useState({ path: initial.coverPath, url: initial.coverUrl });
  const [coverCrop, setCoverCrop] = useState(initial.coverCrop);
  const [editing, setEditing] = useState<{ file?: File; url: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [pending, setPending] = useState(false);
  const [toast, setToast, clearToast] = useToastState<string>();

  const minCapacity = Math.max(GROUP_CAPACITY_MIN, memberCount);
  const nameLen = chars(name.trim()).length;
  const introLen = chars(intro.trim()).length;
  const valid = nameLen >= GROUP_NAME_MIN && introLen >= 1 && cover.path !== "" && capacity >= minCapacity;
  const changed = name.trim() !== initial.name || intro.trim() !== initial.intro || capacity !== initial.capacity || cover.path !== initial.coverPath || JSON.stringify(coverCrop) !== JSON.stringify(initial.coverCrop);

  const onDone = async (crop: CoverCrop) => {
    const pick = editing;
    setEditing(null);
    if (!pick?.file) return setCoverCrop(crop);
    setUploading(true);
    const r = await uploadPhoto(pick.file, "group-cover").catch(() => null);
    setUploading(false);
    if (r?.ok) {
      setCover({ path: r.path, url: pick.url });
      setCoverCrop(crop);
    } else {
      URL.revokeObjectURL(pick.url);
      setToast(r?.message ?? "사진을 올리지 못했어요. 다시 시도해 주세요");
    }
  };

  const save = async () => {
    if (!valid || !changed || pending || uploading) return;
    setPending(true);
    const r = await updateGroup(id, { name: name.trim(), intro: intro.trim(), coverPath: cover.path, coverCrop, capacity }).catch(() => null);
    if (r?.ok) return router.replace(`/groups/${id}/manage`);
    setPending(false);
    setToast(r?.message ?? SAVE_FAILED_TEXT);
  };

  return (
    // --toast-bottom = 아래 버튼 줄 높이(위 8 + 버튼 56 + 아래 8) + 간격. 버튼 줄을 바꾸면 같이 바꾼다
    <form
      className="flex flex-1 flex-col [--toast-bottom:calc(8px+56px+8px+var(--toast-gap))]"
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
    >
      <div className="flex flex-col gap-7 px-gutter pb-6">
        <div className="flex flex-col gap-2.5">
          <span className="text-label-medium text-text-tertiary">커버 사진 (필수)</span>
          <div className={`relative ${coverPreviewH} overflow-hidden rounded-lg border border-border-default bg-border-default`}>
            {cover.url ? (
              <button type="button" disabled={uploading} onClick={() => setEditing({ url: cover.url })} aria-label="커버 사진 영역 다시 맞추기" className="size-full">
                {/* eslint-disable-next-line @next/next/no-img-element -- Storage 원격 사진·고른 파일 미리보기 */}
                <img src={cover.url} alt="" className="size-full object-cover" />
              </button>
            ) : (
              <span className="flex size-full items-center justify-center text-text-secondary">
                <IconCamera className="size-6" />
              </span>
            )}
            <CoverChangeLabel>
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={uploading}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setEditing({ file, url: URL.createObjectURL(file) });
                  e.target.value = "";
                }}
              />
            </CoverChangeLabel>
            {uploading && <span className="absolute inset-x-0 bottom-0 bg-text-primary/60 py-1 text-center text-caption-1-medium text-text-on-brand">올리는 중이에요</span>}
          </div>
          <p className="text-caption-1-regular text-text-tertiary">커버를 누르면 목록·홈에 보일 부분을 다시 맞출 수 있어요</p>
        </div>

        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-2.5">
            <span className="text-label-medium text-text-tertiary">함께 키우는 식물</span>
            <span className="inline-flex w-fit items-center gap-1 rounded-sm bg-bg-brand-weak px-2 lift-py-0.5 text-caption-1-medium text-text-brand">
              <IconSproutFill className="size-3.5" />
              {speciesName}
            </span>
          </div>
          <UnderlineInput label="모임 이름" value={name} max={GROUP_NAME_MAX} onChange={setName} />
          <UnderlineInput label="한 줄 소개" value={intro} max={GROUP_INTRO_MAX} onChange={setIntro} />
          <div className="flex flex-col gap-2">
            <span className="text-label-medium text-text-tertiary">정원</span>
            <div className="flex items-center justify-between">
              <span className="text-caption-1-regular text-text-tertiary">
                지금 멤버 {memberCount}명 · 최대 {GROUP_CAPACITY_MAX}명
              </span>
              <div className="flex items-center gap-3.5">
                <button
                  type="button"
                  aria-label="정원 줄이기"
                  disabled={capacity <= minCapacity}
                  onClick={() => setCapacity((c) => Math.max(minCapacity, c - 1))}
                  className="flex size-9 items-center justify-center rounded-full bg-bg-subtle text-text-secondary disabled:text-text-disabled"
                >
                  <span className="h-0.5 w-3 rounded-[1px] bg-current" />
                </button>
                <span aria-live="polite" className="min-w-[38px] text-center text-title-3 text-text-primary">
                  {capacity}명
                </span>
                <button
                  type="button"
                  aria-label="정원 늘리기"
                  disabled={capacity >= GROUP_CAPACITY_MAX}
                  onClick={() => setCapacity((c) => Math.min(GROUP_CAPACITY_MAX, c + 1))}
                  className="flex size-9 items-center justify-center rounded-full bg-bg-subtle text-text-secondary disabled:text-text-disabled"
                >
                  <IconPlus className="size-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="sticky bottom-0 mt-auto bg-bg-default px-gutter pt-2 pb-[max(8px,env(safe-area-inset-bottom))]">
        <Button type="submit" className="w-full" disabled={!valid || !changed || pending || uploading} aria-busy={pending}>
          {pending ? "저장하는 중이에요" : "저장"}
        </Button>
      </div>
      {toast && <Toast message={toast} onClose={clearToast} />}
      {editing && (
        <CoverCropEditor
          src={editing.url}
          initial={editing.file ? null : coverCrop}
          onDone={onDone}
          onCancel={() => {
            if (editing.file) URL.revokeObjectURL(editing.url);
            setEditing(null);
          }}
        />
      )}
    </form>
  );
}
