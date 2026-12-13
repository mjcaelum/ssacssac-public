package kr.seedforest.app;

import android.webkit.CookieManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // 웹뷰는 쿠키를 조금 뒤에 디스크에 쓴다. 로그인 직후 앱을 끄면 로그인이 사라지므로 화면을 떠날 때 바로 쓴다.
    @Override
    public void onPause() {
        super.onPause();
        CookieManager.getInstance().flush();
    }
}
