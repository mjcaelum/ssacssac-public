// A-LG-01 관리자 로그인. 사이드바 레이아웃 밖이다(proxy.ts가 /admin/login은 통과시킨다).
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { LogoMark } from "@/components/icons";

export default function Page() {
  return (
    <div className="flex min-h-screen items-center justify-center overflow-x-clip bg-bg-subtle">
      <div className="flex w-[440px] flex-col items-center gap-5 rounded-card border border-border-default bg-bg-default p-10">
        <h1 className="inline-flex items-center gap-[5px]">
          <LogoMark className="size-[31px]" />
          <span className="text-[26px] leading-none font-bold tracking-[-0.78px] text-text-primary">싹싹</span>
        </h1>
        <p className="text-body-2-regular text-text-tertiary">서울환경연합 담당자 계정으로 로그인해 주세요</p>
        <AdminLoginForm />
      </div>
    </div>
  );
}
