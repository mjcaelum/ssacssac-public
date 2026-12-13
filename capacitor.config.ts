import { existsSync } from 'node:fs'
import type { CapacitorConfig } from '@capacitor/cli'

// Capacitor CLI는 Node로 이 파일만 읽으므로 .env.local을 자동으로 불러오지 않는다.
if (existsSync('.env.local')) process.loadEnvFile('.env.local')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
if (!supabaseUrl) throw new Error('환경 변수 NEXT_PUBLIC_SUPABASE_URL가 없습니다. .env.local을 확인하세요(.env.example 참고).')

// 출시용 빌드는 새 도메인이 정해진 뒤 CAP_SERVER_URL을 바꿔 만든다(설계 6장)
const url = process.env.CAP_SERVER_URL || 'https://seed-forest-eight.vercel.app'

const config: CapacitorConfig = {
  appId: 'kr.seedforest.app',
  appName: '싹싹',
  webDir: 'native-shell',
  server: { url, errorPath: 'index.html', allowNavigation: [new URL(supabaseUrl).host, '*.kakao.com'] },
  // 없으면 앱이 열려 있을 때 도착한 푸시가 보이지 않는다
  plugins: { FirebaseMessaging: { presentationOptions: ['alert', 'sound'] } },
  // 플러그인 README: SwiftPM 패키지 이름 충돌 방지(Capacitor CLI 8.4.0 이상)
  experimental: { ios: { spm: { packageOptions: { '@capacitor-firebase/messaging': { symlink: true } } } } },
}
export default config
