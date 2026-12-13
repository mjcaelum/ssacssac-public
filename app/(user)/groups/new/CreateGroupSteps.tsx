"use client";
// M-C-05 모임 만들기 조각(CreateGroupForm에서 옮김): 한도 초과 화면, 완료 화면, ① 식물 종류 단계, 아래 버튼 줄 클래스
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { IconCheck } from "@/components/icons";
import { Button, buttonClass } from "@/components/ui/Button";
import { SearchInput } from "@/components/ui/SearchInput";
import { EmptyState } from "@/components/user/EmptyState";
import { NavBar } from "@/components/user/NavBar";
import { PlantThumb } from "@/components/user/PlantThumb";
import { speciesDetail } from "@/components/user/plantText";
import { useDelayedSearch } from "@/components/user/useDelayedSearch";
import { pageShell } from "@/components/user/pageShell";
import { SPECIES_QUERY_MAX } from "@/lib/domain/constants";
import { searchSpecies } from "@/lib/server/actions/plants";
import { ERROR_MESSAGES, type SpeciesOption } from "@/types/contracts";

export const footer = "sticky bottom-0 mt-auto bg-bg-default px-gutter pt-4 pb-[max(16px,env(safe-area-inset-bottom))]";

const searchOrEmpty = (term: string) => searchSpecies(term).catch((): SpeciesOption[] => []);

/** 모임장 한도를 넘어 만들 수 없음 */
export function CreateGroupLimit() {
  return (
    <div className={pageShell.default}>
      <NavBar title="모임 만들기" backHref="/groups" />
      <div className="pt-24">
        <EmptyState icon="caution" title={ERROR_MESSAGES.GROUP_LIMIT} body="모임을 닫으면 새로 만들 수 있어요.">
          <Link href="/groups" replace className={`flex w-40 ${buttonClass("primary", "m")}`}>
            소모임으로 가기
          </Link>
        </EmptyState>
      </div>
    </div>
  );
}

/** 만든 뒤 */
export function CreateGroupDone({ id: created }: { id: string }) {
  return (
    <div className={pageShell.default}>
      <NavBar title="" backHref={`/groups/${created}`} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-20">
        <Image src="/assets/icon3d/check.png" alt="" width={88} height={88} />
        <h1 className="text-title-2 text-text-primary">모임을 만들었어요!</h1>
      </div>
      <div className="flex flex-col gap-2 px-gutter pb-[max(16px,env(safe-area-inset-bottom))]">
        <Link href={`/groups/${created}`} replace className={`flex ${buttonClass("primary", "l")}`}>
          모임으로 가기
        </Link>
        <Link href={`/groups/${created}/write?board=notice`} replace className={`flex ${buttonClass("neutral", "l")}`}>
          첫 공지 쓰기
        </Link>
      </div>
    </div>
  );
}

export function SpeciesStep({ picked, onPick, onNext }: { picked: SpeciesOption | null; onPick: (s: SpeciesOption) => void; onNext: () => void }) {
  const [q, setQ] = useState(picked?.name ?? "");
  const term = q.trim().slice(0, SPECIES_QUERY_MAX);
  const results = useDelayedSearch(term, searchOrEmpty);

  return (
    <>
      <div className="flex flex-col gap-2 px-gutter pt-4 pb-6">
        <h1 className="text-title-1 whitespace-pre-line text-text-primary">{"어떤 식물을\n함께 키울까요?"}</h1>
        <p className="text-label-regular text-text-secondary">모임에 가입하려면 이 식물이 내 식물에 있어야 해요</p>
      </div>
      <div className="px-gutter pb-2">
        <SearchInput
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onClear={() => setQ("")}
          placeholder="식물 이름을 입력해 주세요"
          aria-label="식물 종류 검색"
          maxLength={SPECIES_QUERY_MAX}
        />
      </div>
      {results === null ? (
        <p className="py-6 text-center text-label-regular text-text-tertiary" aria-busy="true">
          찾는 중이에요
        </p>
      ) : results.length === 0 ? (
        <p className="py-6 text-center text-label-regular text-text-tertiary">찾는 식물이 없어요</p>
      ) : (
        <ul aria-label="식물 종류" aria-live="polite">
          {results.map((s) => {
            const on = s.id === picked?.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => onPick(s)}
                  className={`flex w-full items-center gap-3 px-gutter py-2.5 text-left ${on ? "bg-bg-brand-weak" : ""}`}
                >
                  <PlantThumb src={s.imageUrl} className="size-11 rounded-md bg-bg-placeholder" />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`truncate ${on ? "text-body-1-bold text-text-brand" : "text-body-1-bold text-text-primary"}`}>{s.name}</span>
                    <span className="text-caption-1-regular text-text-tertiary">{speciesDetail(s)}</span>
                  </span>
                  {on && <IconCheck className="size-[22px] shrink-0 text-icon-brand" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <div className={footer}>
        <Button className="w-full" disabled={!picked} onClick={onNext}>
          다음
        </Button>
      </div>
    </>
  );
}
