import type { NextConfig } from "next";
import { version } from "./package.json";

const nextConfig: NextConfig = {
  // 설정 화면(M-ST-01) "버전". 값을 따로 넣지 않으면 package.json version
  env: { NEXT_PUBLIC_APP_VERSION: process.env.NEXT_PUBLIC_APP_VERSION || version },
  // 방금 본 탭으로 돌아올 때 30초 동안은 서버에 다시 묻지 않는다. 내가 바꾼 것은 revalidatePath가 바로 비운다.
  // 게시물 상세는 들어올 때마다 새로 읽고(PostView), 피드는 당겨서 새로 고친다(FeedView)
  experimental: { staleTimes: { dynamic: 30 } },
  async headers() {
    return [
      // 다른 사이트가 이 앱을 iframe에 넣어 버튼을 누르게 속이는 것을 막는다
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        ],
      },
      // 운영자 주소가 검색 엔진에 잡히지 않게 한다
      { source: "/admin/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
