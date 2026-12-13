import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig } from 'vitest/config'

// _workspace(에이전트 메모·임시 복사본)의 테스트는 세지 않는다. '@/…'는 tsconfig paths와 같게 저장소 루트
export default defineConfig({
  resolve: { alias: [{ find: /^@\//, replacement: fileURLToPath(new URL('./', import.meta.url)) }] },
  test: { exclude: [...configDefaults.exclude, '_workspace/**'] },
})
