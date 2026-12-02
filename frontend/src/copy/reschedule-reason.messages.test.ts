// docs/요구_예약변경.md — 예약 변경 사유·당일 제한의 화면 문구.
import { describe, expect, it } from 'vitest'
import { errorMessage, messages, reasonLabel } from './messages.ts'

describe('시나리오 8: 당일이라 막히면 환자에게 이유와 의원 전화 안내가 나온다', () => {
  it('SAME_DAY는 서버 문장이 아니라 정해 둔 문구로 바꾼다', () => {
    expect(errorMessage('SAME_DAY', '서버 문장')).not.toBe('서버 문장')
  })

  it('SAME_DAY 문구에 무엇 때문에 안 되는지(진료 당일)가 들어 있다', () => {
    expect(errorMessage('SAME_DAY', '')).toContain('당일')
  })

  it('SAME_DAY 문구에 어떻게 하면 되는지(의원에 전화)가 들어 있다', () => {
    expect(errorMessage('SAME_DAY', '')).toContain('전화')
  })

  it('환자 화면의 안내(오류 문구 + 의원 전화)에 의원 전화번호가 들어 있다', () => {
    const shown = `${errorMessage('SAME_DAY', '')} ${messages.patient.callClinic('02-0000-0001')}`
    expect(shown).toContain('02-0000-0001')
  })
})

describe('시나리오 5: 고를 수 없는 사유로 막힌 경우', () => {
  it('REASON_NOT_ALLOWED는 정해 둔 문구로 바꾼다', () => {
    expect(errorMessage('REASON_NOT_ALLOWED', '서버 문장')).not.toBe('서버 문장')
  })
})

describe('시나리오 7: 직원 화면의 변경 이력에 사유가 보인다', () => {
  it('사유가 없는 예전 이력은 "기록 없음"으로 보인다', () => {
    expect(reasonLabel(null)).toBe('기록 없음')
  })

  it('목록에서 고른 사유는 그 이름으로 보인다', () => {
    expect(reasonLabel({ category: '환자 전화 요청' })).toContain('환자 전화 요청')
  })

  it("'기타'는 직접 쓴 사유가 보인다", () => {
    expect(reasonLabel({ category: '기타', text: '출장 일정이 생겼어요' })).toContain('출장 일정이 생겼어요')
  })
})
