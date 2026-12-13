// 사용자 화면 서버 읽기 중(첫 진입). 탭끼리 옮길 때의 로딩은 각 탭 작업에서 정한다.
export default function UserLoading() {
  return (
    <div role="status" aria-label="불러오는 중" className="flex flex-1 items-center justify-center py-20">
      <span className="size-8 animate-spin rounded-full border-[3px] border-bg-brand-weak border-t-bg-brand" />
    </div>
  );
}
