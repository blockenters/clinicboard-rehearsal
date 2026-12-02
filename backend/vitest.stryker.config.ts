// Stryker 변이 테스트 전용 vitest 설정.
// 기본 설정을 그대로 쓰되, 지금 통과하는 테스트 파일만 돌린다.
// (예약 변경 사유 요구의 테스트 tests/reschedule-reason.test.ts, tests/reschedule-reason.api.test.ts는
//  구현이 아직 없어 실패하므로 뺀다. 구현이 끝나면 여기에 더한다.)
// mergeConfig는 배열을 이어 붙이므로 include를 덮어쓰려면 직접 바꿔야 한다.
import { defineConfig } from 'vitest/config'
import base from './vitest.config'

export default defineConfig({
  ...base,
  test: {
    ...base.test,
    include: [
      'tests/reschedule.test.ts',
      'tests/api.test.ts',
      'tests/reschedule-reason.contract.test.ts',
    ],
  },
})
