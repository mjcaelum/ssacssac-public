"use client";
// M-C-05 모임 만들기 3단계. ① 식물 종류(검색, 직접 입력 없음) → ② 모임 소개(커버 필수, 이름 2~20, 소개 1~100, 정원 5~50) → 완료.
// 커버를 고르면 바로 커버 사진 설정(CoverCropEditor). 완료 = 영역을 들고 ②로, 취소 = 고르기 전으로. 커버를 누르면 같은 사진으로 다시 맞춘다.
// "모임 만들기": 커버(원본 한 장)를 먼저 올리고(createUploadUrl('group-cover')) createGroup. 이미 올린 커버는 다시 올리지 않는다.
// ②에서 뒤로 가면 ①로, ①에서 뒤로 가면 소모임 탭으로.
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { IconCamera, IconSproutFill } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { CoverChangeLabel } from "@/components/user/CoverChangeLabel";
import { CoverCropEditor, coverPreviewH } from "@/components/user/CoverCropEditor";
import { NavBar } from "@/components/user/NavBar";
import { uploadPhoto } from "@/components/user/uploadPhoto";
import { pageShell } from "@/components/user/pageShell";
import { GROUP_CAPACITY_DEFAULT, GROUP_CAPACITY_MAX, GROUP_CAPACITY_MIN, GROUP_INTRO_MAX, GROUP_NAME_MAX, GROUP_NAME_MIN } from "@/lib/domain/constants";
import { chars } from "@/lib/domain/content";
import { createGroup } from "@/lib/server/actions/groups";
import type { CoverCrop, SpeciesOption } from "@/types/contracts";
import { CreateGroupDone, CreateGroupLimit, footer, SpeciesStep } from "./CreateGroupSteps";

export function CreateGroupForm({ canCreate }: { canCreate: boolean }) {
  const router = useRouter();
  // 처음 연 때의 값만 본다: 만든 직후 서버가 다시 그려 canCreate가 false로 와도 완료 화면을 지킨다
  const [allowed] = useState(canCreate);
  const [step, setStep] = useState<"species" | "intro" | "done">("species");
  const [species, setSpecies] = useState<SpeciesOption | null>(null);
  const [created, setCreated] = useState<string | null>(null);

  if (!allowed) {
    return <CreateGroupLimit />;
  }

  if (step === "done" && created) {
    return <CreateGroupDone id={created} />;
  }

  return (
    <div className={pageShell.default}>
      <NavBar title="모임 만들기" onBack={step === "intro" ? () => setStep("species") : () => router.replace("/groups")} />
      {step === "species" ? (
        <SpeciesStep picked={species} onPick={setSpecies} onNext={() => setStep("intro")} />
      ) : (
        species && (
          <IntroStep
            species={species}
            onCreated={(id) => {
              setCreated(id);
              setStep("done");
            }}
          />
        )
      )}
    </div>
  );
}

function IntroStep({ species, onCreated }: { species: SpeciesOption; onCreated: (id: string) => void }) {
  const [cover, setCover] = useState<{ file: File; url: string; path?: string } | null>(null);
  const [coverCrop, setCoverCrop] = useState<CoverCrop | null>(null);
  // 커버 사진 설정을 연 상태. file이 있으면 새로 고른 사진(완료 전까지 cover를 바꾸지 않는다)
  const [editing, setEditing] = useState<{ file?: File; url: string } | null>(null);
  const [name, setName] = useState("");
  const [intro, setIntro] = useState("");
  const [capacity, setCapacity] = useState(GROUP_CAPACITY_DEFAULT);
  const [pending, setPending] = useState(false);
  const [error, setError, clearError] = useToastState<string>();

  const coverUrl = cover?.url;
  useEffect(() => () => void (coverUrl && URL.revokeObjectURL(coverUrl)), [coverUrl]);

  const ready = !!cover && chars(name.trim()).length >= GROUP_NAME_MIN && chars(intro.trim()).length >= 1;

  const submit = async () => {
    if (!ready || pending) return;
    setPending(true);
    try {
      let path = cover.path;
      if (!path) {
        const up = await uploadPhoto(cover.file, "group-cover");
        if (!up.ok) return setError(up.message);
        path = up.path;
        setCover((c) => (c ? { ...c, path } : c));
      }
      const r = await createGroup({ speciesId: species.id, name: name.trim(), intro: intro.trim(), coverPath: path, coverCrop, capacity });
      if (!r.ok) return setError(r.message);
      onCreated(r.id);
    } catch {
      setError("모임을 만들지 못했어요. 다시 시도해 주세요");
    } finally {
      setPending(false);
    }
  };

  const pickInput = (
    <input
      type="file"
      accept="image/*"
      className="sr-only"
      disabled={pending}
      onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) setEditing({ file, url: URL.createObjectURL(file) });
        e.target.value = "";
      }}
    />
  );

  const label = "text-label-medium text-text-tertiary";
  const underline = "flex items-center gap-2 border-b border-border-default pb-2.5 focus-within:border-b-2 focus-within:border-border-brand focus-within:pb-[9px]";
  const input = "min-w-0 flex-1 bg-transparent text-title-3-medium text-text-primary caret-bg-brand outline-none placeholder:text-text-disabled";
  const stepper = "flex size-9 items-center justify-center rounded-full bg-bg-subtle text-title-3 text-text-primary disabled:text-text-disabled";

  return (
    // --toast-bottom = 아래 버튼 줄(footer) 높이(위 16 + 버튼 56 + 아래 16) + 간격. footer를 바꾸면 같이 바꾼다
    <form
      className="flex flex-1 flex-col [--toast-bottom:calc(16px+56px+16px+var(--toast-gap))]"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <h1 className="px-gutter pt-4 pb-6 text-title-1 whitespace-pre-line text-text-primary">{"모임을 소개해\n주세요"}</h1>
      <div className="flex flex-col gap-8 px-gutter">
        <div className="flex flex-col gap-2">
          <p className={label}>커버 사진 (필수)</p>
          {cover ? (
            <div className={`relative ${coverPreviewH} overflow-hidden rounded-card`}>
              <button type="button" disabled={pending} onClick={() => setEditing({ url: cover.url })} aria-label="커버 사진 영역 다시 맞추기" className="size-full">
                {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일 미리보기 */}
                <img src={cover.url} alt="" className="size-full object-cover" />
              </button>
              <CoverChangeLabel>{pickInput}</CoverChangeLabel>
            </div>
          ) : (
            <label className={`flex ${coverPreviewH} cursor-pointer items-center justify-center overflow-hidden rounded-card bg-bg-subtle text-icon-default`}>
              <IconCamera className="size-6" aria-label="커버 사진 고르기" />
              {pickInput}
            </label>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <p className={label}>함께 키우는 식물</p>
          <span className="inline-flex w-fit items-center gap-1 rounded-full bg-bg-brand-weak px-2 lift-py-0.5 text-caption-2-medium text-text-brand">
            <IconSproutFill className="size-3.5" />
            {species.name}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="group-name" className={label}>
            모임 이름
          </label>
          <div className={underline}>
            <input
              id="group-name"
              value={name}
              onChange={(e) => setName(chars(e.target.value).slice(0, GROUP_NAME_MAX).join(""))}
              placeholder="예: 베란다 맨드라미 클럽"
              className={input}
            />
            <span className="shrink-0 text-caption-1-regular text-text-tertiary">
              {chars(name).length}/{GROUP_NAME_MAX}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="group-intro" className={label}>
            한 줄 소개
          </label>
          <div className={underline}>
            <input
              id="group-intro"
              value={intro}
              onChange={(e) => setIntro(chars(e.target.value).slice(0, GROUP_INTRO_MAX).join(""))}
              placeholder="어떤 모임인지 짧게 알려 주세요"
              className={input}
            />
            <span className="shrink-0 text-caption-1-regular text-text-tertiary">
              {chars(intro).length}/{GROUP_INTRO_MAX}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className={label}>정원</p>
          <div className="flex items-center gap-3">
            <p className="flex-1 text-caption-1-regular text-text-tertiary">모임장을 포함 최대 {GROUP_CAPACITY_MAX}명</p>
            <button type="button" aria-label="정원 줄이기" className={stepper} disabled={capacity <= GROUP_CAPACITY_MIN} onClick={() => setCapacity((c) => c - 1)}>
              −
            </button>
            <span className="w-12 text-center text-title-3 text-text-primary" aria-live="polite">
              {capacity}명
            </span>
            <button type="button" aria-label="정원 늘리기" className={stepper} disabled={capacity >= GROUP_CAPACITY_MAX} onClick={() => setCapacity((c) => c + 1)}>
              +
            </button>
          </div>
        </div>
      </div>
      <div className={footer}>
        <Button type="submit" className="w-full" disabled={!ready || pending} aria-busy={pending}>
          {pending ? "만드는 중" : "모임 만들기"}
        </Button>
      </div>
      {error && <Toast message={error} onClose={clearError} />}
      {editing && (
        <CoverCropEditor
          src={editing.url}
          initial={editing.file ? null : coverCrop}
          onDone={(crop) => {
            const { file, url } = editing;
            if (file) setCover({ file, url });
            setCoverCrop(crop);
            setEditing(null);
          }}
          onCancel={() => {
            if (editing.file) URL.revokeObjectURL(editing.url);
            setEditing(null);
          }}
        />
      )}
    </form>
  );
}
