import { describe, expect, it } from 'vitest'
import { AppError } from '../src/common/errors'
import { checkReschedule, daysBetween, inHours, isWeekend, MAX_DAYS_AHEAD, toMinutes, type RescheduleInput } from '../src/rules/reschedule'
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

/** 이 날짜·시각으로 옮기는 입력 (의사는 그대로) */
function to(date: string, time: string): RescheduleInput {
  return input({ target: { doctorId: 'D1', date, time } })
}

/** 막혔을 때 던진 오류. 막히지 않으면 테스트를 실패시킨다. */
function rejection(i: RescheduleInput): AppError {
  try {
    checkReschedule(i)
  } catch (e) {
    expect(e).toBeInstanceOf(AppError)
    return e as AppError
  }
  throw new Error('막혀야 하는데 통과했다')
}

describe('같은 시간 판단: 의사·날짜·시각이 모두 같을 때만 같은 시간이다', () => {
  // 지금 예약: D1, 2027-03-10(수) 10:00
  it('같은 날 같은 시각이라도 다른 의사로는 옮길 수 있다', () => {
    expect(() => checkReschedule(input({ target: { doctorId: 'D2', date: '2027-03-10', time: '10:00' } }))).not.toThrow()
  })

  it('같은 의사·같은 시각이라도 다른 날로는 옮길 수 있다', () => {
    expect(() => checkReschedule(to('2027-03-11', '10:00'))).not.toThrow()
  })

  it('같은 의사·같은 날이라도 다른 시각으로는 옮길 수 있다', () => {
    expect(() => checkReschedule(to('2027-03-10', '15:00'))).not.toThrow()
  })
})

describe('경계: 진료일과 진료 시간', () => {
  it('일요일로는 옮길 수 없다', () => {
    expect(rejection(to('2027-03-14', '15:00')).code).toBe('CLOSED_DAY')
  })

  it('진료 시작 전으로는 옮길 수 없다', () => {
    expect(rejection(to('2027-03-11', '08:30')).code).toBe('OUT_OF_HOURS')
  })

  it('진료 시작 시각(09:00)에는 옮길 수 있다', () => {
    expect(() => checkReschedule(to('2027-03-11', '09:00'))).not.toThrow()
  })

  it('진료 종료 시각(18:00)에 시작하는 예약은 잡을 수 없다', () => {
    expect(rejection(to('2027-03-11', '18:00')).code).toBe('OUT_OF_HOURS')
  })

  it('점심시간 시작 시각(13:00)에는 옮길 수 없다', () => {
    expect(rejection(to('2027-03-11', '13:00')).code).toBe('OUT_OF_HOURS')
  })

  it('점심시간이 끝나는 시각(14:00)에는 옮길 수 있다', () => {
    expect(() => checkReschedule(to('2027-03-11', '14:00'))).not.toThrow()
  })
})

describe('경계: 언제까지 옮길 수 있는가', () => {
  // NOW = 2027-03-08(월) 09:00
  it('지금 이 시각으로는 옮길 수 없다(지난 시간과 같이 본다)', () => {
    expect(rejection(to('2027-03-08', '09:00')).code).toBe('PAST_TIME')
  })

  it(`오늘부터 ${MAX_DAYS_AHEAD}일 뒤까지는 옮길 수 있다`, () => {
    expect(() => checkReschedule(to('2027-05-07', '15:00'))).not.toThrow() // +60일, 금요일
  })
})

describe('막힌 이유는 오류 코드로 구분하고 설명 문구를 함께 준다', () => {
  const cases: [string, RescheduleInput, string][] = [
    ['예약됨이 아닌 예약', input({ appointment: { doctorId: 'D1', date: '2027-03-10', time: '10:00', status: '취소' } }), 'NOT_ACTIVE'],
    ['지금과 같은 시간', to('2027-03-10', '10:00'), 'SAME_SLOT'],
    ['주말', to('2027-03-13', '15:00'), 'CLOSED_DAY'],
    ['30분 단위가 아닌 시각', to('2027-03-11', '15:10'), 'NOT_ON_SLOT'],
    ['진료 시간 밖', to('2027-03-11', '20:00'), 'OUT_OF_HOURS'],
    ['지난 시간', to('2027-03-01', '15:00'), 'PAST_TIME'],
    ['너무 먼 날짜', to('2027-09-01', '15:00'), 'TOO_FAR'],
    ['이미 예약이 있는 시간', input({ slotTaken: true }), 'SLOT_TAKEN'],
  ]

  it.each(cases)('%s(으)로 옮기려 하면 422와 함께 그 이유의 코드로 거절한다', (_, i, code) => {
    const e = rejection(i)
    expect(e.status).toBe(422)
    expect(e.code).toBe(code)
  })

  // 문구 자체는 화면이 코드로 찾으므로 고정하지 않는다. 비어 있지 않은지만 본다.
  it.each(cases)('%s(으)로 옮기려 하면 거절 이유를 설명 문구로 담는다', (_, i) => {
    expect(rejection(i).message).not.toBe('')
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
