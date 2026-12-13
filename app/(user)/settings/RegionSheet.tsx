"use client";
// 우리 동네 고르기 시트(2097:14057): 검색 입력 + 안내 + Sheet/Option Row. 입력할 때마다 searchRegions를 부르고,
// 응답 순서가 뒤바뀌어도 마지막 입력의 결과만 보이게 요청 번호로 거른다. 고르면 setRegion 후 닫는다.
import { useRef, useState } from "react";
import { SearchInput } from "@/components/ui/SearchInput";
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { REGION_QUERY_MAX } from "@/lib/domain/constants";
import { searchRegions, setRegion } from "@/lib/server/actions/account";
import type { RegionOption } from "@/types/contracts";

type Props = { open: boolean; onClose: () => void; current: RegionOption | null; onSaved: (r: RegionOption | null) => void };

export function RegionSheet(props: Props) {
  return (
    <Sheet open={props.open} onClose={props.onClose} title="우리 동네">
      {props.open && <Picker {...props} />}
    </Sheet>
  );
}

function Picker({ current, onSaved }: Props) {
  const [q, setQ] = useState("");
  const [options, setOptions] = useState<RegionOption[]>(current ? [current] : []);
  const [state, setState] = useState<"idle" | "searching" | "error" | "saving">("idle");
  const latest = useRef(0);

  const search = async (text: string) => {
    setQ(text);
    const id = ++latest.current;
    if (!text.trim()) {
      setState("idle");
      return setOptions(current ? [current] : []);
    }
    setState("searching"); // 응답 전에는 "찾는 동네가 없어요"를 보이지 않는다
    try {
      const found = await searchRegions(text.trim());
      if (id !== latest.current) return; // 늦게 온 앞 입력의 응답은 버린다
      setOptions(found);
      setState("idle");
    } catch {
      if (id === latest.current) setState("error");
    }
  };

  // r = null: 동네를 "고르지 않음"으로 되돌린다(mj 결정 2026-11-23)
  const pick = async (r: RegionOption | null) => {
    if (state === "saving") return;
    if (r?.code === current?.code) return onSaved(r);
    setState("saving");
    const res = await setRegion(r?.code ?? null).catch(() => null);
    if (res?.ok) onSaved(r);
    else setState("error");
  };

  return (
    <div className="flex flex-col pb-4" aria-busy={state === "saving"}>
      <div className="flex flex-col gap-2 px-gutter pb-2">
        <SearchInput
          value={q}
          onChange={(e) => search(e.target.value)}
          onClear={() => search("")}
          placeholder="시·군·구 이름"
          aria-label="동네 검색"
          maxLength={REGION_QUERY_MAX}
          data-autofocus
        />
        <p className={`text-caption-1-regular ${state === "error" ? "text-text-danger" : "text-text-tertiary"}`} role={state === "error" ? "alert" : undefined}>
          {state === "error" ? "동네를 불러오거나 저장하지 못했어요. 다시 시도해 주세요." : "날씨 안내에만 써요. 위치 권한은 쓰지 않아요."}
        </p>
      </div>
      <div className="min-h-[224px]">
        {current && !q.trim() && (
          <SheetOptionRow selected={false} disabled={state === "saving"} onClick={() => pick(null)}>
            고르지 않음
          </SheetOptionRow>
        )}
        {options.map((r) => (
          <SheetOptionRow key={r.code} selected={r.code === current?.code} disabled={state === "saving"} onClick={() => pick(r)}>
            {r.label}
          </SheetOptionRow>
        ))}
        {q.trim() && options.length === 0 && state !== "error" && <p className="px-gutter py-4 text-label-regular text-text-tertiary">{state === "searching" ? "찾는 중이에요" : "찾는 동네가 없어요"}</p>}
      </div>
    </div>
  );
}
