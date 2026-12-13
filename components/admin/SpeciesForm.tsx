"use client";
// A-CT-03 식물 정보의 오른쪽 수정 카드. 저장이 실패해도 입력은 그대로 둔다(defaultValue + onSubmit).
import { useRouter } from "next/navigation";
import type { FormEvent } from "react";
import { IconImage } from "@/components/icons";
import { SPECIES_NAME_MAX, SPECIES_SOIL_MAX, SPECIES_SUNLIGHT_MAX, WATER_INTERVAL_MAX, WATER_INTERVAL_MIN } from "@/lib/domain/constants";
import type { SpeciesRow } from "@/types/contracts";
import { ActionNotices } from "./ActionNotices";
import { ADMIN_CARD_TIGHT_CLASS, AdminField } from "./AdminCard";
import { AdminInput } from "./AdminInput";
import { saveSpecies } from "./api";
import { IMAGE_FILE_BUTTON_CLASS, useImageField } from "./image-upload";
import { SAVED, useAdminAction } from "./useAdminAction";

const num = (v: FormDataEntryValue | null) => (String(v).trim() === "" ? null : Number(v));

/** formId: 머리글의 저장 단추가 이 폼을 가리키는 id */
export function SpeciesForm({ formId, row, justCreated }: { formId: string; row: SpeciesRow | null; justCreated: boolean }) {
  const router = useRouter();
  const { pending, error, done, setError, setDone, run } = useAdminAction(justCreated ? SAVED : null);
  const { imagePath, preview, uploading, onFile } = useImageField("species", { path: row?.imagePath ?? null, url: row?.imageUrl ?? null }, setError);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending || uploading) return; // 저장 단추가 머리글에 있어 disabled 대신 여기서 막는다
    const f = new FormData(e.currentTarget);
    const res = await run(
      () =>
        saveSpecies({
          id: row?.id,
          name: String(f.get("name")).trim(),
          imagePath,
          sunlight: String(f.get("sunlight")).trim() || null,
          waterIntervalDays: Number(f.get("waterIntervalDays")),
          soil: String(f.get("soil")).trim() || null,
          tempMin: num(f.get("tempMin")),
          tempMax: num(f.get("tempMax")),
          winterMin: num(f.get("winterMin")),
        }),
      { start: "done", done: SAVED },
    );
    if (!res) return;
    // created=1: 서버가 그 식물이 있는 쪽으로 다시 보내도 "저장했어요."가 남게 주소로 넘긴다(최종 QA M2 F1)
    if (!row) router.replace(`/admin/species?id=${res.id}&created=1`);
    router.refresh();
  }

  return (
    <form id={formId} onSubmit={onSubmit} onChange={() => setDone(null)} className={ADMIN_CARD_TIGHT_CLASS}>
      <h2 className="text-title-3 text-text-primary">{row?.name ?? "새 식물"}</h2>
      <ActionNotices error={error} done={done} />
      <AdminField label="기본 그림" hint="참여자가 대표 사진을 넣지 않은 식물에 보여요">
        <div className="flex items-center gap-3">
          <div className="flex size-[72px] shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primitive-grey-200">
            {/* eslint-disable-next-line @next/next/no-img-element -- 업로드 직후 blob 미리보기와 서명 URL */}
            {preview ? <img src={preview} alt="" className="size-full object-cover" /> : <IconImage className="size-[18px] text-icon-subtle" aria-hidden />}
          </div>
          <label className={IMAGE_FILE_BUTTON_CLASS}>
            {uploading ? "올리는 중…" : "이미지 바꾸기"}
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} disabled={uploading} className="sr-only" />
          </label>
        </div>
      </AdminField>
      <AdminField label="식물 이름" htmlFor="sp-name">
        <AdminInput id="sp-name" name="name" required maxLength={SPECIES_NAME_MAX} defaultValue={row?.name} />
      </AdminField>
      <AdminField label="햇빛" htmlFor="sp-sun">
        <AdminInput id="sp-sun" name="sunlight" maxLength={SPECIES_SUNLIGHT_MAX} defaultValue={row?.sunlight ?? ""} placeholder="예: 많이" />
      </AdminField>
      <AdminField label="권장 물 주기" htmlFor="sp-water" hint="일 단위, 1~60">
        <AdminInput id="sp-water" name="waterIntervalDays" type="number" required min={WATER_INTERVAL_MIN} max={WATER_INTERVAL_MAX} step={1} defaultValue={row?.waterIntervalDays ?? ""} placeholder="3" />
      </AdminField>
      <AdminField label="흙" htmlFor="sp-soil">
        <AdminInput id="sp-soil" name="soil" maxLength={SPECIES_SOIL_MAX} defaultValue={row?.soil ?? ""} />
      </AdminField>
      <AdminField label="적정 기온" htmlFor="sp-tmin" hint="℃. 최저 ~ 최고">
        <div className="flex items-center gap-2">
          <AdminInput id="sp-tmin" name="tempMin" type="number" step="any" defaultValue={row?.tempMin ?? ""} placeholder="15" aria-label="적정 최저 기온" />
          <span className="text-text-tertiary">~</span>
          <AdminInput name="tempMax" type="number" step="any" defaultValue={row?.tempMax ?? ""} placeholder="25" aria-label="적정 최고 기온" />
        </div>
      </AdminField>
      <AdminField label="겨울 최저 기온" htmlFor="sp-winter" hint="이보다 추우면 창가·베란다·실외 식물에 안내">
        <AdminInput id="sp-winter" name="winterMin" type="number" step="any" defaultValue={row?.winterMin ?? ""} placeholder="10" />
      </AdminField>
    </form>
  );
}
