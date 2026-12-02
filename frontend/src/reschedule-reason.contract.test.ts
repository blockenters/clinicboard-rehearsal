// docs/요구_예약변경.md — 화면이 보내는 예약 변경 요청과 받는 변경 이력이 계약(contracts)에 맞는지 확인.
import { AppointmentChange, PATIENT_REASONS, RescheduleRequest, STAFF_REASONS } from '@clinicboard/contracts'
import { describe, expect, it } from 'vitest'

const slot = { date: '2027-03-11', time: '15:00' }
const reasonOf = (category: string) => (category === '기타' ? { category, text: '직접 쓴 사유' } : { category })

describe('계약: 화면이 보내는 예약 변경 요청', () => {
  it('환자 화면의 사유 목록으로 만든 요청은 모두 계약에 맞는다', () => {
    for (const category of PATIENT_REASONS) {
      expect(RescheduleRequest.safeParse({ ...slot, reason: reasonOf(category) }).success, category).toBe(true)
    }
  })

  it('직원 화면의 사유 목록으로 만든 요청은 모두 계약에 맞는다', () => {
    for (const category of STAFF_REASONS) {
      expect(RescheduleRequest.safeParse({ ...slot, doctorId: 'D1', reason: reasonOf(category) }).success, category).toBe(true)
    }
  })

  it('시나리오 3: 사유를 고르지 않은 요청은 계약에 맞지 않는다', () => {
    expect(RescheduleRequest.safeParse(slot).success).toBe(false)
  })

  it("시나리오 4: '기타'에 공백만 쓰면 맞지 않고, 100자는 맞고 101자는 맞지 않는다", () => {
    const etc = (text: string) => RescheduleRequest.safeParse({ ...slot, reason: { category: '기타', text } }).success
    expect(etc('  \t ')).toBe(false)
    expect(etc('나'.repeat(100))).toBe(true)
    expect(etc('나'.repeat(101))).toBe(false)
  })

  it('시나리오 5: 환자 화면의 사유 목록에 직원용 사유(의사 일정, 환자 전화 요청)는 없다', () => {
    expect(PATIENT_REASONS).not.toContain('의사 일정')
    expect(PATIENT_REASONS).not.toContain('환자 전화 요청')
  })
})

describe('계약: 직원 화면이 받는 변경 이력', () => {
  const base = { id: 1, fromDate: '2027-03-10', fromTime: '10:00', toDate: '2027-03-11', toTime: '15:00', actorType: '환자', actorName: '환자하나', at: '2027-03-08 09:10:00' }

  it('시나리오 7: 사유가 있는 이력을 읽는다', () => {
    expect(AppointmentChange.parse({ ...base, reason: { category: '개인 일정' } }).reason).toEqual({ category: '개인 일정' })
  })

  it('시나리오 7: 사유가 없는 예전 이력(reason: null)도 읽는다', () => {
    expect(AppointmentChange.parse({ ...base, reason: null }).reason).toBeNull()
  })
})
