"use client";
// M-LG-04 키보드 높이(ApplicantForm에서 옮김)
import { useEffect, useState } from "react";

/** 화면 키보드 높이(visualViewport가 줄어든 만큼). "다음"을 키보드 위에 붙이는 데 쓴다.
 *  smooth: 키보드가 오르내린 변화(resize)면 미끄러지게, 화면을 끄는 중(scroll)이면 그대로 따라붙게 */
export function useKeyboardInset() {
  const [kb, setKb] = useState({ inset: 0, smooth: false });
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = (e?: Event) => {
      const inset = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      // 주소창이 줄고 느는 정도는 키보드로 보지 않는다
      setKb({ inset: inset > 80 ? inset : 0, smooth: e?.type === "resize" });
    };
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);
  return kb;
}
