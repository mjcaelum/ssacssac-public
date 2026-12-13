// 하단 탭 레이아웃 (홈/관리/피드/소모임/MY, 다른 사람 피드). 폭 최대 480px 가운데.
// 본문 아래를 BottomBar 높이 --tabbar-h(96 = 위 14 + 알약 66 + 아래 16) + 안전 영역만큼 띄운다. 토스트는 막대 위 10px(시안 M-MY-01 기록 올린 뒤 2482:24029).
// v1.6: FAB은 레이아웃에 없고 화면마다 둔다(피드·MY "기록하기").
import { BottomBar } from "@/components/user/BottomBar";

export default function TabsLayout({ children }: LayoutProps<"/">) {
  return (
    // 여백은 화면의 <main> 안쪽에 둔다: 회색 화면 아래가 흰 띠로 남지 않게(BottomBar 페이드가 화면 배경색으로 이어짐)
    <div className="mx-auto flex w-full max-w-app flex-1 flex-col [&>main]:pb-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] [--toast-bottom:calc(var(--tabbar-h)+10px)]">
      {children}
      <BottomBar />
    </div>
  );
}
