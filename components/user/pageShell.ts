// 화면 틀 클래스 상수. 요소(div·main·form)가 곳마다 달라 컴포넌트가 아니라 문자열로 둔다. 서버 컴포넌트에서도 쓴다.
// 덧붙는 클래스는 `${상수} …`로 뒤에 붙인다(원래 문자열과 글자 순서까지 같게).

/** 탭 밖 화면의 바깥 틀: 가운데 최대 폭, 화면 높이, 세로 쌓기 + 배경(흰 / 연회색). 오류·찾을 수 없음 화면은 모양이 달라 쓰지 않는다 */
export const pageShell = {
  default: "mx-auto flex min-h-dvh w-full max-w-app flex-col bg-bg-default",
  subtle: "mx-auto flex min-h-dvh w-full max-w-app flex-col bg-bg-subtle",
} as const;

/** 화면 아래 고정 줄(모임 글 상세 댓글 줄, 모임 화면 안내 줄) */
export const fixedBottomBarClass = "fixed inset-x-0 bottom-0 z-(--z-bottom-bar) mx-auto max-w-app border-t border-border-default bg-bg-default";
