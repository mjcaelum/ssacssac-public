"use client";
// M-MG-03 식물 추가·수정의 둔 곳·물 주기 고르기 시트(PlantForm에서 옮김)
import { Sheet } from "@/components/ui/Sheet";
import { SheetOptionRow } from "@/components/ui/SheetOptionRow";
import { LOCATION_LABEL } from "@/components/user/plantText";
import { WATER_INTERVAL_MAX, WATER_INTERVAL_MIN } from "@/lib/domain/constants";
import type { Location } from "@/types/contracts";

const LOCATIONS = Object.keys(LOCATION_LABEL) as Location[];
const INTERVALS = Array.from({ length: WATER_INTERVAL_MAX - WATER_INTERVAL_MIN + 1 }, (_, i) => i + WATER_INTERVAL_MIN);

type SheetProps<T> = { open: boolean; onClose: () => void; value: T; onPick: (v: T) => void };

export function LocationSheet({ open, onClose, value, onPick }: SheetProps<Location>) {
  return (
    <Sheet open={open} onClose={onClose} title="어디에 두나요?">
      <div className="pb-5">
        {LOCATIONS.map((loc) => (
          <SheetOptionRow key={loc} selected={loc === value} onClick={() => onPick(loc)}>
            {LOCATION_LABEL[loc]}
          </SheetOptionRow>
        ))}
      </div>
    </Sheet>
  );
}

export function IntervalSheet({ open, onClose, value, onPick }: SheetProps<number | null>) {
  return (
    <Sheet open={open} onClose={onClose} title="물 주기">
      <div className="pb-5">
        {INTERVALS.map((d) => (
          <SheetOptionRow key={d} selected={d === value} onClick={() => onPick(d)}>
            {d}일마다
          </SheetOptionRow>
        ))}
      </div>
    </Sheet>
  );
}
