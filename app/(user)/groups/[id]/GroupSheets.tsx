"use client";
// M-C-02 소모임 화면의 ⋯ 모임 메뉴 시트와 "내 식물에 없음" 시트(GroupView에서 옮김)
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { sheetActionRowClass } from "@/components/ui/SheetOptionRow";
import { josa } from "@/components/user/format";
import { PlantThumb } from "@/components/user/PlantThumb";
import type { GroupDetail } from "@/types/contracts";

type MenuProps = { open: boolean; onClose: () => void; groupId: string; groupName: string; isMember: boolean; onReport: () => void; onLeave: () => void };

export function GroupMenuSheet({ open, onClose, groupId: id, groupName, isMember, onReport, onLeave }: MenuProps) {
  const router = useRouter();
  return (
    <Sheet open={open} onClose={onClose} title={groupName}>
      <div className="pb-4">
        <button type="button" className={`${sheetActionRowClass} text-text-primary`} onClick={() => router.push(`/groups/${id}/info`)}>
          모임 정보 보기
        </button>
        <button type="button" className={`${sheetActionRowClass} text-text-primary`} onClick={onReport}>
          모임 신고하기
        </button>
        {isMember && (
          <button type="button" className={`${sheetActionRowClass} text-text-danger`} onClick={onLeave}>
            모임 나가기
          </button>
        )}
      </div>
    </Sheet>
  );
}

export function SpeciesRequiredSheet({ open, onClose, groupId: id, species }: { open: boolean; onClose: () => void; groupId: string; species: GroupDetail["species"] }) {
  const router = useRouter();
  return (
    <Sheet open={open} onClose={onClose} title={`${josa(species.name, "을", "를")} 먼저 키워 주세요`}>
      <div className="flex flex-col gap-4 px-gutter pb-5">
        <p className="text-body-2-regular text-text-secondary">내 식물에 {josa(species.name, "을", "를")} 추가하면 바로 가입돼요.</p>
        <div className="flex items-center gap-3 rounded-card bg-bg-elevated p-3">
          <PlantThumb src={species.imageUrl} className="size-11 rounded-md bg-bg-placeholder" />
          <span className="truncate text-body-1-bold text-text-primary">{species.name}</span>
        </div>
        <Button className="w-full" onClick={() => router.push(`/plants/new?group=${id}`)}>
          {species.name} 추가하고 가입하기
        </Button>
      </div>
    </Sheet>
  );
}
