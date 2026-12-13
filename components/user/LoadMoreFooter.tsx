// 무한 목록 끝 줄(아래 표시줄): 실패하면 다시 버튼, 아니면 children(불러오는 중 등). 감지용 ref는 이 div에 붙는다.
// 두 모양을 지금 화면 그대로 둔다(글자·여백 통일은 하지 않음, REFACTOR R-F-19):
// - plain: 소모임 목록·모임 게시판·MY 환경활동·식물 기록 전체. "불러오지 못했어요. 다시 시도"
// - underline: 멤버·이웃·피드 격자. aria-live, 밑줄 "불러오지 못했어요. 다시 불러오기"
import type { ReactNode, RefObject } from "react";

type Props = {
  variant: "plain" | "underline";
  sentinel: RefObject<HTMLDivElement | null>;
  error: boolean;
  onRetry: () => void;
  children: ReactNode;
};

export function LoadMoreFooter({ variant, sentinel, error, onRetry, children }: Props) {
  if (variant === "plain") {
    return (
      <div ref={sentinel} className="py-4 text-center text-label-regular text-text-tertiary">
        {error ? (
          <button type="button" onClick={onRetry} className="text-label-medium text-text-secondary">
            불러오지 못했어요. 다시 시도
          </button>
        ) : (
          children
        )}
      </div>
    );
  }
  return (
    <div ref={sentinel} aria-live="polite" className="flex justify-center py-6 text-caption-1-regular text-text-tertiary">
      {error ? (
        <button type="button" onClick={onRetry} className="text-label-medium text-text-secondary underline">
          불러오지 못했어요. 다시 불러오기
        </button>
      ) : (
        children
      )}
    </div>
  );
}

/** "불러오는 중이에요"(aria-busy). 소모임 목록·모임 게시판은 글자 "불러오는 중"만 쓴다 */
export function LoadingMore() {
  return <span aria-busy="true">불러오는 중이에요</span>;
}
