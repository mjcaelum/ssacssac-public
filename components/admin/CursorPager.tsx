import Link from "next/link";

/** 커서 목록 아래 "처음으로 / 다음". first는 처음이 아닐 때만, next는 다음 쪽이 있을 때만 넘긴다 */
export function CursorPager({ first, next }: { first?: string; next?: string }) {
  if (!first && !next) return null;
  return (
    <div className="flex items-center justify-center gap-4 text-label-medium text-text-secondary">
      {first && <Link href={first}>처음으로</Link>}
      {next && <Link href={next}>다음</Link>}
    </div>
  );
}
