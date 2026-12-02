// docs/요구_예약변경.md — 백엔드가 요청을 검사할 때 쓰는 계약(contracts) 스키마 확인.
import {
  AppointmentChange,
  PATIENT_REASONS,
  REASON_TEXT_MAX,
  RescheduleErrorCode,
  RescheduleRequest,
  STAFF_REASONS,
} from '@clinicboard/contracts'
import { describe, expect, it } from 'vitest'

const slot = { date: '2027-03-11', time: '15:00' }
const ok = (body: unknown) => RescheduleRequest.safeParse(body).success

describe('계약: 예약 변경 요청의 사유', () => {
  it('시나리오 3: 사유가 없으면 요청 형식이 맞지 않는다', () => {
    expect(ok(slot)).toBe(false)
  })

  it("시나리오 4: '기타'를 고르고 공백만 쓰거나 안 쓰면 형식이 맞지 않는다", () => {
    expect(ok({ ...slot, reason: { category: '기타', text: '   ' } })).toBe(false)
    expect(ok({ ...slot, reason: { category: '기타' } })).toBe(false)
  })

  it('시나리오 4: 직접 쓴 사유는 100자면 맞고 101자면 맞지 않는다', () => {
    expect(REASON_TEXT_MAX).toBe(100)
    expect(ok({ ...slot, reason: { category: '기타', text: '가'.repeat(100) } })).toBe(true)
    expect(ok({ ...slot, reason: { category: '기타', text: '가'.repeat(101) } })).toBe(false)
  })

  it('시나리오 5: 환자 사유 목록과 직원 사유 목록은 요구 문서와 같다', () => {
    expect([...PATIENT_REASONS]).toEqual(['개인 일정', '증상 변화', '기타'])
    expect([...STAFF_REASONS]).toEqual(['환자 전화 요청', '의사 일정', '기타'])
    expect(PATIENT_REASONS).not.toContain('의사 일정')
  })

  it('목록에 없는 사유는 형식이 맞지 않는다', () => {
    expect(ok({ ...slot, reason: { category: '그냥' } })).toBe(false)
  })

  it('직원 요청은 의사를 함께 바꿀 수 있다', () => {
    expect(ok({ ...slot, doctorId: 'D1', reason: { category: '의사 일정' } })).toBe(true)
  })
})

describe('계약: 변경 이력과 오류 코드', () => {
  const base = { id: 1, fromDate: '2027-03-10', fromTime: '10:00', toDate: '2027-03-11', toTime: '15:00', actorType: '직원', actorName: '직원하나', at: '2027-03-08 09:10:00' }

  it('시나리오 7: 이력 한 줄은 사유를 담는다', () => {
    expect(AppointmentChange.parse({ ...base, reason: { category: '기타', text: '출장' } }).reason).toEqual({ category: '기타', text: '출장' })
  })

  it('시나리오 7: 사유가 없는 예전 이력은 reason이 null이다', () => {
    expect(AppointmentChange.parse({ ...base, reason: null }).reason).toBeNull()
  })

  it('시나리오 1·5·6·8: 예약 변경 오류 코드에 당일·사유·상태 코드가 있다', () => {
    expect(RescheduleErrorCode.options).toEqual(expect.arrayContaining(['SAME_DAY', 'REASON_NOT_ALLOWED', 'NOT_ACTIVE']))
  })
})
