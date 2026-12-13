"use client";
// M-MG-03 식물 추가·수정 (v1.6 코드, Figma 2066:10179 추가, 2066:10592 수정, 2097:13554 삭제 확인, 2482:23055 소모임 가입 중).
// 라벨 위·값 크게·밑줄 구분의 한 열 폼. 종류·둔 곳·물 주기는 누르면 시트가 열린다.
// 소모임 가입 중(joining): 위에 안내 줄, 종류 고정(자물쇠), 버튼 "등록하고 가입하기" → createPlant 뒤 joinGroup → 모임으로(가입 토스트).
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useTransition } from "react";
import { IconInfo, IconSprout } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Toast } from "@/components/ui/Toast";
import { useToastState } from "@/components/ui/useToastState";
import { Toggle } from "@/components/ui/Toggle";
import { josa } from "@/components/user/format";
import { NavBar } from "@/components/user/NavBar";
import { notifyMissionDone } from "@/components/user/firstMission";
import { LOCATION_LABEL } from "@/components/user/plantText";
import { seasonTag } from "@/components/user/postText";
import { uploadPhoto } from "@/components/user/uploadPhoto";
import { pageShell } from "@/components/user/pageShell";
import { PLANT_NICKNAME_MAX } from "@/lib/domain/constants";
import { joinGroup } from "@/lib/server/actions/groups";
import { createPlant, deletePlant, updatePlant } from "@/lib/server/actions/plants";
import { ERROR_MESSAGES, type Location, type MissionId, type PlantFormInit, type PlantInput, type PlantJoining, type SpeciesOption } from "@/types/contracts";
import { Field, PlantPhotoInput } from "./PlantFormFields";
import { IntervalSheet, LocationSheet } from "./PlantOptionSheets";
import { SpeciesSheet } from "./SpeciesSheet";

type Props = PlantFormInit & { prefill?: { species: SpeciesOption | null; name: string | null }; joining?: PlantJoining | null };

export function PlantForm({ plant, species: initSpecies, showSeedToggle, seasonNumber, canAdd, prefill, joining = null }: Props) {
  const router = useRouter();
  const editing = plant !== null;
  const [nickname, setNickname] = useState(plant?.nickname ?? prefill?.name?.slice(0, PLANT_NICKNAME_MAX) ?? "");
  const [species, setSpecies] = useState<SpeciesOption | null>(initSpecies ?? prefill?.species ?? null);
  const [custom, setCustom] = useState<string | null>(plant?.customSpecies ?? (prefill?.species ? null : prefill?.name ?? null));
  const [location, setLocation] = useState<Location>(plant?.location ?? "indoor");
  const [interval, setIntervalDays] = useState<number | null>(
    plant?.waterIntervalDays ?? initSpecies?.waterIntervalDays ?? prefill?.species?.waterIntervalDays ?? null,
  );
  // 씨앗으로 한 번 저장한 식물은 끌 수 없다(mj 결정 2026-11-23). 켤 때는 확인 팝업을 거친다
  const savedSeed = plant?.isSeedForest ?? false;
  const [isSeed, setIsSeed] = useState(savedSeed);
  const [confirmSeed, setConfirmSeed] = useState(false);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [sheet, setSheet] = useState<"species" | "location" | "interval" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError, clearError] = useToastState<string>();
  const [pending, startTransition] = useTransition();
  const seedId = useId();
  const fileId = useId();

  useEffect(() => () => (photo ? URL.revokeObjectURL(photo.url) : undefined), [photo]);

  // 씨앗의 숲 씨앗(목록 종류)은 종류의 권장 간격을 따르고 바꿀 수 없다
  const intervalLocked = isSeed && species !== null;
  const shownInterval = intervalLocked ? species.waterIntervalDays : interval;
  const ready = nickname.trim().length > 0 && (species !== null || custom !== null) && shownInterval !== null && (editing || canAdd);
  const imageSrc = photo?.url ?? plant?.imageUrl ?? null;

  const submit = () => {
    if (!ready || pending) return;
    startTransition(async () => {
      let photoPath = plant?.photoPath ?? null;
      if (photo) {
        const up = await uploadPhoto(photo.file, "plant");
        if (!up.ok) return setError(up.message);
        photoPath = up.path;
      }
      const input: PlantInput = {
        nickname: nickname.trim(),
        speciesId: species?.id ?? null,
        customSpecies: species ? null : custom,
        location,
        waterIntervalDays: shownInterval,
        photoPath,
        isSeedForest: isSeed,
      };
      const result = editing ? await updatePlant(plant.id, input) : await createPlant(input);
      if (!result.ok) return setError(result.message);
      const to = `/plants/${"id" in result ? result.id : plant!.id}`;
      // 첫 미션 완료 안내는 옮겨 간 화면(식물 상세, 소모임 가입이면 그 모임)에서 보인다
      if ("missionDone" in result) notifyMissionDone(result.missionDone as MissionId | undefined, { at: joining ? `/groups/${joining.groupId}` : to });
      if (joining) {
        // 식물은 남기고 가입 결과만 모임 화면에 넘긴다(GROUP_FULL이면 그 화면이 토스트)
        const joined = await joinGroup(joining.groupId);
        return router.replace(`/groups/${joining.groupId}${joined.ok ? "?joined=1" : `?joinError=${joined.code}`}`);
      }
      router.replace(to);
    });
  };

  const remove = () => {
    if (!plant || pending) return;
    setConfirmDelete(false);
    startTransition(async () => {
      const result = await deletePlant(plant.id);
      if (!result.ok) return setError(result.message);
      router.replace("/manage");
    });
  };

  return (
    <div className={pageShell.default}>
      <NavBar title={editing ? "식물 정보 수정" : ""} />
      {joining && (
        <p className="mx-gutter mb-5 flex items-center gap-1.5 rounded-md bg-bg-brand-weak px-3.5 py-2.5 text-caption-1-medium text-text-brand">
          <IconInfo className="size-4 shrink-0" />
          {josa(joining.speciesName, "을", "를")} 등록하면 {joining.groupName}에 바로 가입돼요
        </p>
      )}
      {!editing && <h1 className="px-gutter pb-6 text-title-1 whitespace-pre-line text-text-primary">{"키우는 식물을\n등록해 주세요"}</h1>}

      <form
        className="flex flex-1 flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <div className="flex flex-col gap-10 px-gutter pt-1">
          <PlantPhotoInput fileId={fileId} imageSrc={imageSrc} editing={editing} onPick={(file) => setPhoto({ file, url: URL.createObjectURL(file) })} />

          <Field
            label="종류"
            value={species?.name ?? custom}
            placeholder="종류를 골라 주세요"
            onClick={joining ? undefined : () => setSheet("species")}
            locked={!!joining}
          />

          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${fileId}-nick`} className="text-label-medium text-text-tertiary">
              별명
            </label>
            <div className="flex items-center gap-2 border-b border-border-default pb-2.5 focus-within:border-b-2 focus-within:border-border-brand focus-within:pb-[9px]">
              <input
                id={`${fileId}-nick`}
                value={nickname}
                onChange={(e) => setNickname(e.target.value.slice(0, PLANT_NICKNAME_MAX))}
                maxLength={PLANT_NICKNAME_MAX}
                placeholder="예: 부엌 창가 바질"
                required
                className="min-w-0 flex-1 bg-transparent text-title-2 text-text-primary caret-bg-brand outline-none placeholder:text-input-placeholder placeholder:text-text-disabled"
              />
              <span className="shrink-0 text-caption-1-regular text-text-tertiary" aria-live="polite">
                {nickname.length}/{PLANT_NICKNAME_MAX}
              </span>
            </div>
          </div>

          <Field label="어디에 두나요?" value={LOCATION_LABEL[location]} onClick={() => setSheet("location")} />

          <Field
            label="물 주기"
            value={shownInterval ? `${shownInterval}일마다` : null}
            placeholder="골라 주세요"
            onClick={intervalLocked ? undefined : () => setSheet("interval")}
            hint={species && `${josa(species.name, "은", "는")} ${species.waterIntervalDays}일마다 주는 걸 권장해요`}
          />

          {showSeedToggle && (
            <div className="flex items-start gap-2.5 py-3.5">
              <IconSprout className="size-5 shrink-0 text-icon-brand" />
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <p id={seedId} className="text-body-2-medium text-text-primary">
                  씨앗의 숲 씨앗이에요
                </p>
                <p className="text-caption-1-regular text-text-tertiary">
                  {savedSeed
                    ? "씨앗의 숲 씨앗으로 저장해서 끌 수 없어요"
                    : <>켜면 이 식물의 기록에 &quot;{seasonNumber === null ? "시즌" : seasonTag(seasonNumber)}&quot; 태그가 붙어요</>}
                </p>
              </div>
              <Toggle
                checked={isSeed}
                onCheckedChange={(on) => (on ? setConfirmSeed(true) : setIsSeed(false))}
                disabled={savedSeed}
                aria-labelledby={seedId}
              />
            </div>
          )}
        </div>

        <div className="flex-1" />
        <div className="flex flex-col items-center gap-3 px-gutter pt-6 pb-[max(16px,env(safe-area-inset-bottom))]">
          {!editing && !canAdd && <p className="text-label-regular text-text-danger">{ERROR_MESSAGES.PLANT_LIMIT}</p>}
          <Button type="submit" className="w-full" disabled={!ready || pending} aria-busy={pending}>
            {editing ? "저장하기" : joining ? "등록하고 가입하기" : "등록하기"}
          </Button>
          {editing && (
            <div className="flex flex-col items-center gap-0.5 pt-2">
              <button type="button" className="text-label-medium text-text-danger" onClick={() => setConfirmDelete(true)} disabled={pending}>
                이 식물 삭제
              </button>
              <p className="text-caption-1-regular text-text-tertiary">삭제해도 이 식물로 올린 기록은 남아요</p>
            </div>
          )}
        </div>
      </form>

      <SpeciesSheet
        open={sheet === "species"}
        onClose={() => setSheet(null)}
        onPick={(s) => {
          setSpecies(s);
          setCustom(null);
          setIntervalDays(s.waterIntervalDays);
          setSheet(null);
        }}
        onCustom={(name) => {
          setSpecies(null);
          setCustom(name);
          setIntervalDays(null);
          setSheet(null);
        }}
      />
      <LocationSheet
        open={sheet === "location"}
        onClose={() => setSheet(null)}
        value={location}
        onPick={(loc) => {
          setLocation(loc);
          setSheet(null);
        }}
      />
      <IntervalSheet
        open={sheet === "interval"}
        onClose={() => setSheet(null)}
        value={interval}
        onPick={(d) => {
          setIntervalDays(d);
          setSheet(null);
        }}
      />
      <Dialog
        open={confirmSeed}
        onClose={() => setConfirmSeed(false)}
        title="씨앗의 숲 씨앗으로 할까요?"
        body="켜고 저장하면 나중에 다시 끌 수 없어요."
        confirm={{
          label: "켜기",
          onClick: () => {
            setIsSeed(true);
            setConfirmSeed(false);
          },
        }}
      />
      {plant && (
        <Dialog
          open={confirmDelete}
          onClose={() => setConfirmDelete(false)}
          tone="destructive"
          title={`${josa(plant.nickname, "을", "를")} 삭제할까요?`}
          body={
            <>
              물주기 기록이 함께 지워져요.
              <br />
              올린 기록은 그대로 남아요.
            </>
          }
          confirm={{ label: "삭제", onClick: remove }}
        />
      )}
      {error && <Toast message={error} onClose={clearError} />}
    </div>
  );
}
