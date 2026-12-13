"use client";
// 첫 미션 완료 안내(spec 3장 완료 안내 1~4, 6014:11358·11566·6006:9835·6014:12190). notifyMissionDone이 보낸 안내를
// 하단 탭 바로 위 씨앗 박사 말풍선으로 띄우고, 관련 탭([data-tab])에 빛나는 링을 두른다. 어둡게 덮지 않아 탭은 그대로 누른다.
// at이 있으면(저장 뒤 화면이 바뀌는 경우) 그 경로에 도착했을 때 띄운다. 탭을 누르거나 다른 화면으로 가거나 말풍선을 누르면 닫히고,
// autoClose(물 주기·기록)는 3.5초 뒤 닫힌다. 하단 탭이 없는 화면(식물·게시물 상세)에서는 말풍선만.
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { GUIDE_EVENT, type Guide } from "./firstMission";
import { SeedDoctorBubble } from "./SeedDoctorBubble";

type Shown = Guide & { at: string; seen: boolean };
type Ring = { top: number; left: number; width: number; height: number };

export function MissionGuide() {
  const pathname = usePathname();
  const [guide, setGuide] = useState<Shown | null>(null);
  const [rings, setRings] = useState<Ring[]>([]);

  useEffect(() => {
    const on = (e: Event) => {
      const g = (e as CustomEvent<Guide>).detail;
      setGuide({ ...g, at: g.at ?? window.location.pathname, seen: false });
    };
    window.addEventListener(GUIDE_EVENT, on);
    return () => window.removeEventListener(GUIDE_EVENT, on);
  }, []);

  // 도착하면 보이고, 본 뒤 다른 화면으로 가면 닫는다(렌더 중에 맞춘다)
  const visible = guide !== null && pathname === guide.at;
  if (guide && visible && !guide.seen) setGuide({ ...guide, seen: true });
  if (guide && !visible && guide.seen) setGuide(null);

  useEffect(() => {
    if (!visible) return;
    const measure = () =>
      setRings(
        guide.tabs.flatMap((t) => {
          const r = document.querySelector(`[data-tab="${t}"]`)?.getBoundingClientRect();
          return r ? [{ top: r.top - 6, left: r.left - 2, width: r.width + 4, height: r.height + 12 }] : [];
        }),
      );
    measure();
    window.addEventListener("resize", measure);
    // 같은 탭을 다시 누르면 경로가 그대로라 따로 닫는다
    const onClick = (e: MouseEvent) => (e.target as Element).closest?.("[data-tab]") && setGuide(null);
    document.addEventListener("click", onClick);
    const timer = guide.autoClose ? setTimeout(() => setGuide(null), 3500) : undefined;
    return () => {
      window.removeEventListener("resize", measure);
      document.removeEventListener("click", onClick);
      clearTimeout(timer);
    };
  }, [visible, guide]);

  if (!visible) return null;
  return (
    <>
      {rings.map((r, i) => (
        <div
          key={i}
          aria-hidden
          className="tab-glow pointer-events-none fixed z-(--z-coach) rounded-card border-2 border-border-brand bg-bg-brand/10"
          style={r}
        />
      ))}
      <div
        role="status"
        className="fixed inset-x-0 bottom-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] z-(--z-coach) mx-auto max-w-app px-4"
        onClick={() => setGuide(null)}
      >
        <SeedDoctorBubble message={guide.text} situation="missionDone" className="rise" />
      </div>
    </>
  );
}
