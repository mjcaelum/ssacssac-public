// 바깥 링크 열기: 앱(Capacitor)은 시스템 브라우저(@capacitor/browser), 웹은 새 창. useActivityApply의 apply도 이 함수를 쓴다.
export async function openExternal(url: string) {
  try {
    const { Capacitor } = await import("@capacitor/core");
    if (Capacitor.isNativePlatform()) {
      const { Browser } = await import("@capacitor/browser");
      return await Browser.open({ url });
    }
  } catch {
    /* 아래 window.open으로 */
  }
  window.open(url, "_blank", "noopener");
}
