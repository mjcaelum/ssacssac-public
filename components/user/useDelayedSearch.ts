"use client";
// 검색어가 바뀌고 200ms 뒤에 찾고, 늦게 온 옛 검색 결과는 버린다(종류 검색 시트, 모임 만들기, 피드 종류 필터).
// enabled가 false면 찾지 않는다(시트가 닫혀 있을 때). 실패 처리는 search가 정한다(.catch를 붙이거나 안 붙이거나).
// search는 렌더마다 바뀌지 않는 함수여야 한다(서버 액션 또는 모듈 상수).
import { useEffect, useRef, useState } from "react";

export function useDelayedSearch<T>(term: string, search: (term: string) => Promise<T[]>, enabled = true): T[] | null {
  const [results, setResults] = useState<T[] | null>(null);
  const latest = useRef("");

  useEffect(() => {
    if (!enabled) return;
    latest.current = term;
    const t = setTimeout(async () => {
      const found = await search(term);
      if (latest.current === term) setResults(found);
    }, 200);
    return () => clearTimeout(t);
  }, [enabled, term, search]);

  return results;
}
