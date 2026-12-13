// 이웃 버튼 (v1.6 M-FD-05 Figma 2482:20706 전 / 2482:20855 뒤, 예전 Button/Bookmark). false "이웃 추가" / true "✓ 이웃"(초록). 동작은 쓰는 곳에서.
// 함수·테이블 이름은 bookmark 그대로 둔다(02-contracts M-FD-05).
import { IconCheck, IconPlus } from "@/components/icons";

export function BookmarkButton({ bookmarked, onClick }: { bookmarked: boolean; onClick: () => void }) {
  const Icon = bookmarked ? IconCheck : IconPlus;
  return (
    <button
      type="button"
      aria-label="이웃" // 이름은 고정하고 상태는 aria-pressed로만 읽힌다(글자까지 바뀌면 두 번 읽음, QA BM F1)
      aria-pressed={bookmarked}
      onClick={onClick}
      className={`inline-flex h-[34px] shrink-0 items-center gap-1 lift-h rounded-[17px] border pr-3.5 pl-3 text-label-bold whitespace-nowrap transition-colors motion-reduce:transition-none ${
        bookmarked ? "border-border-brand bg-bg-brand-weak text-text-brand" : "border-border-default bg-bg-default text-text-primary"
      }`}
    >
      <Icon className={`size-4 ${bookmarked ? "text-icon-brand" : "text-icon-default"}`} />
      {bookmarked ? "이웃" : "이웃 추가"}
    </button>
  );
}
