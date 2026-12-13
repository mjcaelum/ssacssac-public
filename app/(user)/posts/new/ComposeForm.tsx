"use client";
// M-MY-02 기록하기(v1.6 제목 "피드에 글쓰기"): 사진(가로로 넘김, 맨 앞 "+ N/4", × 빼기, 첫 장이 대표), 글(500자), 어떤 식물인가요?(필수), 공개 범위, 올리기.
// 쓰던 내용(사진·글)이 있을 때 뒤로 가면 나가기 확인(v1.6 2482:23990). 브라우저 뒤로 가기는 막지 않는다.
// M-MY-03 기록 수정(edit): 같은 폼에 원래 사진·글·식물·공개 범위를 채우고 "수정 완료" → updatePost.
// 올리기: 사진을 하나씩 올린 뒤(이미 올린 사진은 다시 올리지 않음) createPost. 사진이 하나라도 실패하면 글을 올리지 않고 입력을 그대로 둔다.
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { IconChevronRight, IconClose, IconLock, IconPlus, IconSprout } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { SheetPlantRow } from "@/components/ui/SheetPlantRow";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { NavBar } from "@/components/user/NavBar";
import { notifyMissionDone } from "@/components/user/firstMission";
import { seasonTagTone } from "@/components/user/plantText";
import { seasonTag } from "@/components/user/postText";
import { useLeaveConfirm } from "@/components/user/useLeaveConfirm";
import { usePhotoPicker } from "@/components/user/usePhotoPicker";
import { pageShell } from "@/components/user/pageShell";
import { POST_BODY_MAX, POST_PHOTOS_MAX } from "@/lib/domain/constants";
import { createPost, updatePost } from "@/lib/server/actions/posts";
import type { ComposeInit, PostEdit, PostInput } from "@/types/contracts";
import { SpeciesSheet } from "../../plants/SpeciesSheet";

type Plant = PostInput["plant"];

// 사진 줄 높이: 사진 추가 칸과 사진 칸이 같다
const tileH = "h-[190px]";

type Props = ComposeInit & { edit?: { id: string } & Pick<PostEdit, "input" | "photoUrls"> };

export function ComposeForm({ myPlants, preselectedPlantId, bodyPlaceholder, edit }: Props) {
  const router = useRouter();
  const [error, setError, clearError] = useToastState<string>();
  const { photos, addFiles, removePhoto, uploadAll } = usePhotoPicker({
    initial: edit && { paths: edit.input.photoPaths, urls: edit.photoUrls },
    max: POST_PHOTOS_MAX,
    kind: "post",
    onError: setError,
  });
  const [body, setBody] = useState(edit?.input.body ?? "");
  const [plant, setPlant] = useState<Plant | null>(
    edit ? edit.input.plant : preselectedPlantId ? { kind: "mine", plantId: preselectedPlantId } : null,
  );
  const [isPrivate, setIsPrivate] = useState(edit?.input.isPrivate ?? false);
  const [sheet, setSheet] = useState<"plant" | "species" | "visibility" | null>(null);
  const [pending, setPending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  // 시트가 닫힐 때 오는 close 이벤트가 방금 연 다른 시트(식물 → 직접 입력)를 닫지 않게, 그 시트가 열려 있을 때만 닫는다
  const closeSheet = (which: typeof sheet) => setSheet((s) => (s === which ? null : s));

  const plantLabel =
    plant?.kind === "mine" ? myPlants.find((p) => p.id === plant.plantId)?.nickname : plant?.kind === "other" ? plant.name : undefined;

  const submit = async () => {
    if (pending || !plant || photos.length === 0) return;
    setPending(true);
    try {
      const { paths, failed } = await uploadAll();
      if (failed > 0) return setError(`사진 ${failed}장을 올리지 못했어요. 다시 올려 주세요`);

      const input = { photoPaths: paths, body, plant, isPrivate };
      if (edit) {
        const r = await updatePost(edit.id, input);
        if (!r.ok) return setError(r.message);
        return router.replace(`/posts/${edit.id}`);
      }
      const result = await createPost(input);
      if (!result.ok) return setError(result.message);
      const s = result.suggestAddPlant;
      const q = s ? `?suggest=${encodeURIComponent(s.name)}${s.speciesId ? `&species=${s.speciesId}` : ""}` : "";
      notifyMissionDone(result.missionDone, { isPrivate, customPlant: plant.kind !== "mine", at: `/posts/${result.id}` });
      router.replace(`/posts/${result.id}${q}`);
    } catch {
      setError(edit ? "수정하지 못했어요. 다시 시도해 주세요" : "기록을 올리지 못했어요. 다시 시도해 주세요");
    } finally {
      setPending(false);
    }
  };

  const leave = useLeaveConfirm(!edit && (photos.length > 0 || body.trim().length > 0), "작성 중인 기록을 지울까요?");
  const row = "flex w-full items-center gap-2.5 py-3.5 text-left";
  return (
    // --toast-bottom = 아래 버튼 줄 높이(위 12 + 버튼 56 + 아래 16) + 간격. 버튼 줄을 바꾸면 같이 바꾼다
    <div className={`${pageShell.default} [--toast-bottom:calc(12px+56px+16px+var(--toast-gap))]`}>
      <NavBar
        title={edit ? "기록 수정" : "피드에 글쓰기"}
        onBack={leave.onBack}
      />
      <form
        className="flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex gap-2.5 overflow-x-auto px-gutter-card pt-1 [scrollbar-width:none]">
          <button
            type="button"
            onClick={() => fileInput.current?.click()}
            disabled={photos.length >= POST_PHOTOS_MAX || pending}
            aria-label={`사진 추가, ${photos.length}/${POST_PHOTOS_MAX}`}
            className={`flex ${tileH} w-[110px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-default bg-bg-elevated text-icon-default disabled:text-icon-subtle`}
          >
            <IconPlus className="size-6" />
            <span className="text-caption-1-medium text-text-tertiary">
              {photos.length}/{POST_PHOTOS_MAX}
            </span>
          </button>
          {photos.map((p, i) => (
            <div key={p.key} className={`relative ${tileH} w-[150px] shrink-0 overflow-hidden rounded-lg bg-bg-placeholder`}>
              {/* eslint-disable-next-line @next/next/no-img-element -- 고른 파일 미리보기 */}
              <img src={p.url} alt={`사진 ${i + 1}${i === 0 ? " (대표)" : ""}`} className="size-full object-cover" />
              <button
                type="button"
                aria-label={`사진 ${i + 1} 빼기`}
                disabled={pending}
                onClick={() => removePhoto(p.key)}
                className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-text-primary text-text-on-brand"
              >
                <IconClose className="size-3.5" strokeWidth={2.4} />
              </button>
            </div>
          ))}
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = ""; // 같은 사진을 다시 고를 수 있게
            }}
          />
        </div>

        <label className="flex h-[228px] flex-col gap-2 px-gutter pt-4 pb-3">
          <span className="sr-only">내용</span>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value.slice(0, POST_BODY_MAX))}
            maxLength={POST_BODY_MAX}
            placeholder={bodyPlaceholder}
            className="flex-1 resize-none bg-transparent text-body-1-regular text-text-primary caret-bg-brand outline-none placeholder:text-text-disabled"
          />
          <span className="text-right text-caption-1-regular text-text-tertiary">
            {body.length}/{POST_BODY_MAX}
          </span>
        </label>

        <div className="h-2 bg-bg-subtle" />
        <div className="flex flex-col gap-[5px] px-gutter pt-2">
          <button type="button" aria-haspopup="dialog" onClick={() => setSheet("plant")} className={row}>
            <IconSprout className="size-5 text-icon-brand" />
            <span className="flex-1 text-body-2-medium text-text-primary">어떤 식물인가요?</span>
            <span className={`truncate text-body-2-bold ${plantLabel ? "text-text-brand" : "text-text-tertiary"}`}>
              {plantLabel ?? "골라 주세요"}
            </span>
            <IconChevronRight className="size-[18px] shrink-0 text-text-tertiary" />
          </button>
          <button type="button" aria-haspopup="dialog" onClick={() => setSheet("visibility")} className={row}>
            <IconLock className="size-5 text-icon-default" />
            <span className="flex-1 text-body-2-medium text-text-primary">공개 범위</span>
            <span className="text-body-2-bold text-text-primary">{isPrivate ? "나만 보기" : "공개"}</span>
            <IconChevronRight className="size-[18px] shrink-0 text-text-tertiary" />
          </button>
        </div>

        <div className="flex-1" />
        <div className="sticky bottom-0 bg-bg-default px-gutter pt-3 pb-[max(16px,env(safe-area-inset-bottom))]">
          <Button type="submit" className="w-full" disabled={pending || !plant || photos.length === 0} aria-busy={pending}>
            {pending ? (edit ? "저장하는 중이에요" : "올리는 중이에요") : edit ? "수정 완료" : "올리기"}
          </Button>
        </div>
      </form>

      <Sheet open={sheet === "plant"} onClose={() => closeSheet("plant")} title="어떤 식물인가요?">
        <div className="pb-4">
          {myPlants.map((p) => (
            <SheetPlantRow
              key={p.id}
              selected={plant?.kind === "mine" && plant.plantId === p.id}
              name={p.nickname}
              days={`D+${p.daysGrown}`}
              photoUrl={p.imageUrl}
              seasonTag={p.seedTag ? seasonTag(p.seedTag.seasonNumber) : undefined}
              seasonTagTone={p.seedTag ? seasonTagTone(p.seedTag) : undefined}
              onClick={() => {
                setPlant({ kind: "mine", plantId: p.id });
                setSheet(null);
              }}
            />
          ))}
          {myPlants.length > 0 && <div className="mx-gutter my-2 h-px bg-border-default" />}
          <button
            type="button"
            onClick={() => setSheet("species")}
            className={`flex w-full items-center gap-3 px-gutter py-2.5 text-left ${plant?.kind === "other" ? "bg-bg-brand-weak" : ""}`}
          >
            <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-bg-placeholder text-icon-brand">
              <IconPlus className="size-5" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-body-1-bold text-text-primary">
                직접 입력{plant?.kind === "other" ? ` · ${plant.name}` : ""}
              </span>
              <span className="text-caption-1-regular text-text-tertiary">목록에서 종류를 찾거나 이름을 적어요</span>
            </span>
            <IconChevronRight className="size-[18px] shrink-0 text-text-tertiary" />
          </button>
        </div>
      </Sheet>
      <SpeciesSheet
        open={sheet === "species"}
        onClose={() => closeSheet("species")}
        onPick={(s) => {
          setPlant({ kind: "other", speciesId: s.id, name: s.name });
          setSheet(null);
        }}
        onCustom={(name) => {
          setPlant({ kind: "other", speciesId: null, name });
          setSheet(null);
        }}
      />
      <Sheet open={sheet === "visibility"} onClose={() => closeSheet("visibility")} title="공개 범위">
        <div className="pb-4">
          {[false, true].map((v) => (
            <SheetOptionRow
              key={String(v)}
              selected={isPrivate === v}
              onClick={() => {
                setIsPrivate(v);
                setSheet(null);
              }}
            >
              {v ? "나만 보기" : "공개"}
            </SheetOptionRow>
          ))}
        </div>
      </Sheet>
      {leave.dialog}
      {error && <Toast message={error} onClose={clearError} />}
    </div>
  );
}
