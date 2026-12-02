import swc from 'unplugin-swc'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // NestJS는 데코레이터에서 생성자 인자의 형식을 읽어 주입한다. 그 정보를 남기려고 SWC로 변환한다.
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: ['src/rules/**', 'src/masking.ts', 'src/appointments/**'],
      reporter: ['text'],
    },
  },
})
