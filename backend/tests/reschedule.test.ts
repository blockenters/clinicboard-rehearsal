import { describe, expect, it } from 'vitest'
import { checkReschedule, daysBetween, inHours, isWeekend, toMinutes, type RescheduleInput } from '../src/rules/reschedule'
import { NOW } from './helpers'

const hours = { open: '09:00', close: '18:00', lunchStart: '13:00', lunchEnd: '14:00' }

function input(change: Partial<RescheduleInput> = {}): RescheduleInput {
  return {
    appointment: { doctorId: 'D1', date: '2027-03-10', time: '10:00', status: '예약됨' },
    target: { doctorId: 'D1', date: '2027-03-11', time: '15:00' },
    now: NOW,
    hours,
    slotTaken: false,
    actor: '직원',
    reason: { category: '환자 전화 요청' },
    ...change,
  }
}

describe('예약 변경 규칙', () => {
  it('빈 시간으로 옮길 수 있다', () => {
    checkReschedule(input())
  })

  it('취소된 예약은 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ appointment: { doctorId: 'D1', date: '2027-03-10', time: '10:00', status: '취소' } }))).toThrow()
  })

  it('같은 시간으로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-10', time: '10:00' } }))).toThrow()
  })

  it('주말로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-13', time: '15:00' } }))).toThrow()
  })

  it('30분 단위가 아니면 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-11', time: '15:10' } }))).toThrow()
  })

  it('진료 시간 밖으로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-11', time: '20:00' } }))).toThrow()
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-11', time: '13:30' } }))).toThrow()
  })

  it('지난 시간으로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-03-01', time: '15:00' } }))).toThrow()
  })

  it('너무 먼 날짜로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D1', date: '2027-09-01', time: '15:00' } }))).toThrow()
  })

  it('이미 예약이 있는 시간으로는 옮길 수 없다', () => {
    expect(() => checkReschedule(input({ slotTaken: true }))).toThrow()
  })
})

describe('도우미', () => {
  it('시간을 분으로 바꾼다', () => {
    expect(toMinutes('09:30')).toBe(570)
  })

  it('주말을 알아낸다', () => {
    expect(isWeekend('2027-03-13')).toBe(true)
    expect(isWeekend('2027-03-10')).toBe(false)
  })

  it('날 수를 센다', () => {
    expect(daysBetween(NOW, new Date('2027-03-10T15:00:00'))).toBe(2)
  })

  it('진료 시간인지 본다', () => {
    expect(inHours('10:00', hours)).toBe(true)
    expect(inHours('22:00', hours)).toBe(false)
  })
})
