// docs/요구_예약변경.md — 예약 변경 규칙(checkReschedule)에 행위자·사유·당일 제한을 더한 것의 단위 테스트.
import { describe, expect, it } from 'vitest'
import { AppError } from '../src/common/errors'
import { checkReschedule, type RescheduleInput } from '../src/rules/reschedule'
import { NOW } from './helpers'

const hours = { open: '09:00', close: '18:00', lunchStart: '13:00', lunchEnd: '14:00' }
const TODAY = '2027-03-08' // NOW의 날짜

function input(change: Partial<RescheduleInput> = {}): RescheduleInput {
  return {
    appointment: { doctorId: 'D1', date: '2027-03-10', time: '10:00', status: '예약됨' },
    target: { doctorId: 'D1', date: '2027-03-11', time: '15:00' },
    now: NOW,
    hours,
    slotTaken: false,
    actor: '환자',
    reason: { category: '개인 일정' },
    ...change,
  }
}

/** 막히면 오류 코드를, 통과하면 undefined를 돌려준다. */
function codeOf(i: RescheduleInput): string | undefined {
  try {
    checkReschedule(i)
  } catch (e) {
    if (e instanceof AppError) return e.code
    throw e
  }
  return undefined
}

const todayAppt = { doctorId: 'D1', date: TODAY, time: '15:00', status: '예약됨' }

describe('시나리오 1: 환자는 진료일이 오늘인 예약을 옮기지 못한다', () => {
  it('환자가 오늘 예약을 오늘 다른 시간으로 옮기면 SAME_DAY(422)로 막힌다', () => {
    const i = input({ appointment: todayAppt, target: { doctorId: 'D1', date: TODAY, time: '16:00' } })
    expect(codeOf(i)).toBe('SAME_DAY')
    try {
      checkReschedule(i)
    } catch (e) {
      expect((e as AppError).status).toBe(422)
    }
  })

  it('환자가 오늘 예약을 다른 날로 옮겨도 SAME_DAY로 막힌다', () => {
    expect(codeOf(input({ appointment: todayAppt, target: { doctorId: 'D1', date: '2027-03-09', time: '15:00' } }))).toBe('SAME_DAY')
  })

  it('환자가 진료일이 내일인 예약은 옮길 수 있다', () => {
    const tomorrow = { doctorId: 'D1', date: '2027-03-09', time: '10:00', status: '예약됨' }
    expect(codeOf(input({ appointment: tomorrow, target: { doctorId: 'D1', date: '2027-03-10', time: '15:00' } }))).toBeUndefined()
  })

  it('오늘 예약에 직원용 사유까지 겹치면 당일 제한(SAME_DAY)을 먼저 알린다', () => {
    const i = input({ appointment: todayAppt, target: { doctorId: 'D1', date: '2027-03-09', time: '15:00' }, reason: { category: '의사 일정' } })
    expect(codeOf(i)).toBe('SAME_DAY')
  })
})

describe('시나리오 2: 직원은 진료일이 오늘인 예약도 옮길 수 있다', () => {
  it('직원은 오늘 예약을 오늘 다른 시간으로 옮길 수 있다', () => {
    const i = input({ actor: '직원', reason: { category: '환자 전화 요청' }, appointment: todayAppt, target: { doctorId: 'D1', date: TODAY, time: '16:00' } })
    expect(codeOf(i)).toBeUndefined()
  })

  it('직원은 오늘 예약을 다른 날로 옮길 수 있다', () => {
    const i = input({ actor: '직원', reason: { category: '환자 전화 요청' }, appointment: todayAppt, target: { doctorId: 'D1', date: '2027-03-09', time: '15:00' } })
    expect(codeOf(i)).toBeUndefined()
  })
})

describe('시나리오 5: 행위자별로 고를 수 있는 사유가 다르다', () => {
  it('환자가 직원용 사유(의사 일정)를 고르면 REASON_NOT_ALLOWED로 막힌다', () => {
    expect(codeOf(input({ reason: { category: '의사 일정' } }))).toBe('REASON_NOT_ALLOWED')
  })

  it('환자가 직원용 사유(환자 전화 요청)를 고르면 REASON_NOT_ALLOWED로 막힌다', () => {
    expect(codeOf(input({ reason: { category: '환자 전화 요청' } }))).toBe('REASON_NOT_ALLOWED')
  })

  it('직원이 환자용 사유(개인 일정)를 고르면 REASON_NOT_ALLOWED로 막힌다', () => {
    expect(codeOf(input({ actor: '직원', reason: { category: '개인 일정' } }))).toBe('REASON_NOT_ALLOWED')
  })

  it('환자는 환자용 사유(개인 일정, 증상 변화, 기타)를 고를 수 있다', () => {
    expect(codeOf(input({ reason: { category: '개인 일정' } }))).toBeUndefined()
    expect(codeOf(input({ reason: { category: '증상 변화' } }))).toBeUndefined()
    expect(codeOf(input({ reason: { category: '기타', text: '출장' } }))).toBeUndefined()
  })

  it('직원은 직원용 사유(환자 전화 요청, 의사 일정, 기타)를 고를 수 있다', () => {
    expect(codeOf(input({ actor: '직원', reason: { category: '환자 전화 요청' } }))).toBeUndefined()
    expect(codeOf(input({ actor: '직원', reason: { category: '의사 일정' } }))).toBeUndefined()
    expect(codeOf(input({ actor: '직원', reason: { category: '기타', text: '진료실 공사' } }))).toBeUndefined()
  })
})

describe('시나리오 6: 취소된 예약은 사유가 있어도 옮기지 못한다', () => {
  const cancelled = { doctorId: 'D1', date: '2027-03-10', time: '10:00', status: '취소' }

  it('환자가 사유를 골라도 NOT_ACTIVE로 막힌다', () => {
    expect(codeOf(input({ appointment: cancelled, reason: { category: '개인 일정' } }))).toBe('NOT_ACTIVE')
  })

  it('직원이 사유를 골라도 NOT_ACTIVE로 막힌다', () => {
    expect(codeOf(input({ appointment: cancelled, actor: '직원', reason: { category: '환자 전화 요청' } }))).toBe('NOT_ACTIVE')
  })
})
