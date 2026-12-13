"use client";
// 첫 미션 코치마크(spec 3장 코치마크 1~4, 6006:9378·9392·9593·9812). ?coach=<미션>이 있으면 [data-coach="<미션>"]을 찾아
// 보이게 스크롤한 뒤 화면 전체(상태 바·하단 탭 포함)를 어둡게 덮고 그 자리만 구멍 + 펄스 링 + 씨앗 박사 말풍선을 띄운다.
// 구멍을 누르면 닫고 대상의 원래 동작(click), 어두운 곳·Esc는 닫기만(카드에서 시작한 표시도 지운다, QA F3). 쿼리는 띄운 뒤(또는 못 찾으면) 지운다.
// 쿼리를 지우면 전체 불러오기에서는 화면이 다시 그려져 대상 요소가 바뀌므로, 잴 때·누를 때마다 대상을 다시 찾는다(QA F2).
// data-coach-next가 붙은 링크(피드 첫 기록)는 같은 코치마크를 이어 가도록 ?coach=를 붙여 연다(게시물 상세 응원 버튼).
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, type CSSProperties } from "react";
import { useModalDialog } from "@/components/ui/useModalDialog";
import { bubblePosition, clearFromCard, coachText } from "./firstMission";
import { SeedDoctorBubble } from "./SeedDoctorBubble";

const PAD = 4; // 구멍을 대상보다 4px 크게

const sameBox = (a: Box, b: Box) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;

/** 지금 화면에 붙어 있는 대상. 다시 그려져 옛 요소가 떨어져 나갔으면 새 요소를 찾는다 */
const liveTarget = (el: HTMLElement, mission: string) =>
  el.isConnected ? el : (document.querySelector<HTMLElement>(`[data-coach="${mission}"]`) ?? el);

type Box = { top: number; left: number; width: number; height: number; radius: string };

export function boxOf(el: Element, pad = PAD): Box {
  const r = el.getBoundingClientRect();
  const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 12;
  return { top: r.top - pad, left: r.left - pad, width: r.width + pad * 2, height: r.height + pad * 2, radius: `${radius + pad}px` };
}

/** 대상 자리만 뚫린 어두운 층(Overlay/Dim과 같은 grey/900 50%). ring = 흰 테두리 두께 */
export function Spotlight({ box, ring = 0, pulse = false }: { box: Box; ring?: number; pulse?: boolean }) {
  const style: CSSProperties = { top: box.top, left: box.left, width: box.width, height: box.height, borderRadius: box.radius };
  return (
    <>
      <div
        aria-hidden
        className="dim-in pointer-events-none fixed"
        style={{ ...style, boxShadow: `${ring ? `0 0 0 ${ring}px var(--color-bg-default), ` : ""}0 0 0 9999px rgb(25 31 40 / 0.5)` }}
      />
      {pulse && <div aria-hidden className="coach-pulse pointer-events-none fixed border-2 border-bg-default" style={style} />}
    </>
  );
}

export function Coachmark() {
  const params = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const coach = params.get("coach");
  const [shown, setShown] = useState<{ el: HTMLElement; box: Box; text: string; mission: string } | null>(null);
  const ref = useModalDialog(shown !== null);

  useEffect(() => {
    const text = coachText(coach);
    if (!coach) return;
    const clear = () => {
      const q = new URLSearchParams(window.location.search);
      q.delete("coach");
      // 서버를 다시 읽지 않게 주소만 바꾼다(App Router가 useSearchParams와 맞춰 준다)
      window.history.replaceState(null, "", `${window.location.pathname}${q.size ? `?${q}` : ""}`);
    };
    if (!text) return clear();
    let tries = 0;
    let timer: ReturnType<typeof setTimeout>;
    const find = () => {
      const el = document.querySelector<HTMLElement>(`[data-coach="${coach}"]`);
      if (!el) {
        // 피드처럼 늦게 그려지는 목록을 2초까지 기다린다
        if (++tries < 20) timer = setTimeout(find, 100);
        else clear();
        return;
      }
      el.scrollIntoView({ block: "center", inline: "nearest" });
      requestAnimationFrame(() => {
        setShown({ el, box: boxOf(el), text, mission: coach });
        clear();
      });
    };
    find();
    return () => clearTimeout(timer);
  }, [coach]);

  // 화면 회전·주소창 변화로 대상 자리가 바뀌면 다시 잰다(띄울 때 한 번 걸고 그동안 유지)
  const isShown = shown !== null;
  useEffect(() => {
    if (!isShown) return;
    const remeasure = () =>
      setShown((s) => {
        if (!s) return s;
        const el = liveTarget(s.el, s.mission);
        if (!el.isConnected) return s; // 새 요소가 아직 없으면 옛 자리를 그대로 둔다
        const box = boxOf(el);
        return el === s.el && sameBox(box, s.box) ? s : { ...s, el, box };
      });
    // 쿼리를 지운 뒤 화면이 다시 그려지면(전체 불러오기) 새 요소 기준으로 다시 잰다
    const observer = new MutationObserver(remeasure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", remeasure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", remeasure);
    };
  }, [isShown]);

  // 다른 화면으로 가면 닫는다(렌더 중에 맞춘다)
  const [shownPath, setShownPath] = useState(pathname);
  if (shownPath !== pathname) {
    setShownPath(pathname);
    if (shown) setShown(null);
  }

  if (!shown) return null;
  const { box, el, text, mission } = shown;
  const pos = bubblePosition({ top: box.top, bottom: box.top + box.height }, window.innerHeight);

  return (
    <dialog
      ref={ref}
      aria-label={text}
      onClose={() => setShown(null)}
      onCancel={clearFromCard}
      onClick={(e) => {
        const inside = e.clientX >= box.left && e.clientX <= box.left + box.width && e.clientY >= box.top && e.clientY <= box.top + box.height;
        ref.current?.close(); // 닫아야 뒤 화면의 inert가 풀려 원래 동작이 먹는다
        if (!inside) return clearFromCard();
        const target = liveTarget(el, mission);
        const href = target.getAttribute("href");
        if (target.hasAttribute("data-coach-next") && href) router.push(`${href}${href.includes("?") ? "&" : "?"}coach=${mission}`);
        else target.click();
      }}
      className="fixed inset-0 m-0 size-full max-h-none max-w-none bg-transparent p-0 backdrop:bg-transparent"
    >
      <Spotlight box={box} pulse />
      <div className="pointer-events-none fixed inset-x-0 mx-auto max-w-app px-4" style={pos}>
        <SeedDoctorBubble message={text} situation="coachmark" className="dim-in" />
      </div>
    </dialog>
  );
}
