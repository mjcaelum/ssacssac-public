"use client";
// M-MG-04 종류 검색 시트 (Figma 2066:10635). 입력할 때마다 식물 정보에서 찾고 일치 글자를 강조한다. 맨 아래 "직접 입력".
// 시안의 "실내 · 물 7~10일"은 받을 값이 없어 "물 N일마다 · 기온 범위"만 보여 준다(계약 SpeciesOption).
import { useState } from "react";
import { IconChevronRight } from "@/components/icons";
import { SearchInput } from "@/components/ui/SearchInput";
import { Sheet } from "@/components/ui/Sheet";
import { PlantThumb } from "@/components/user/PlantThumb";
import { speciesDetail } from "@/components/user/plantText";
import { useDelayedSearch } from "@/components/user/useDelayedSearch";
import { SPECIES_QUERY_MAX } from "@/lib/domain/constants";
import { searchSpecies } from "@/lib/server/actions/plants";
import type { SpeciesOption } from "@/types/contracts";

type Props = {
  open: boolean;
  onClose: () => void;
  onPick: (species: SpeciesOption) => void;
  onCustom: (name: string) => void;
};

function Highlight({ name, q }: { name: string; q: string }) {
  const i = q ? name.toLowerCase().indexOf(q.toLowerCase()) : -1;
  if (i < 0) return <>{name}</>;
  return (
    <>
      {name.slice(0, i)}
      <b className="font-medium text-text-brand">{name.slice(i, i + q.length)}</b>
      {name.slice(i + q.length)}
    </>
  );
}

export function SpeciesSheet({ open, onClose, onPick, onCustom }: Props) {
  const [q, setQ] = useState("");
  const term = q.trim().slice(0, SPECIES_QUERY_MAX);
  // .catch 없음: 실패하면 결과가 그대로 남는다(지금 동작 유지, 모임 만들기·피드 필터는 빈 목록)
  const results = useDelayedSearch(term, searchSpecies, open);

  return (
    <Sheet open={open} onClose={onClose} title="식물 종류 찾기">
      <div className="flex min-h-[50dvh] flex-col gap-2 px-gutter pb-5">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onClear={() => setQ("")}
          placeholder="식물 이름을 입력해 주세요"
          aria-label="식물 종류 검색"
          maxLength={SPECIES_QUERY_MAX}
        />
        {results === null ? (
          <p className="py-6 text-center text-label-regular text-text-tertiary" aria-busy="true">
            찾는 중이에요
          </p>
        ) : results.length === 0 ? (
          <p className="py-6 text-center text-label-regular text-text-tertiary">찾는 식물이 없어요</p>
        ) : (
          <ul className="divide-y divide-border-default" aria-live="polite">
            {results.map((s) => (
              <li key={s.id}>
                <button type="button" className="flex w-full items-center gap-3 py-2.5 text-left" onClick={() => onPick(s)}>
                  <PlantThumb src={s.imageUrl} className="size-11 rounded-md bg-bg-placeholder" />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-body-1-regular text-text-primary">
                      <Highlight name={s.name} q={term} />
                    </span>
                    <span className="text-caption-1-regular text-text-tertiary">{speciesDetail(s)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {term && (
          <button
            type="button"
            onClick={() => onCustom(term)}
            className="mt-2 flex items-center gap-2 rounded-md bg-bg-subtle px-3.5 py-3 text-left"
          >
            <span className="flex-1 text-label-regular text-text-tertiary">찾는 식물이 없나요?</span>
            <span className="max-w-[55%] truncate text-label-bold text-text-brand">&apos;{term}&apos; 직접 입력</span>
            <IconChevronRight className="size-4 shrink-0 text-text-brand" />
          </button>
        )}
      </div>
    </Sheet>
  );
}
