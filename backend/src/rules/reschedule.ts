// 예약 변경 규칙. 예약을 다른 시간으로 옮겨도 되는지 판단한다.
// DB를 직접 보지 않는다. 필요한 값은 모두 인자로 받는다.
import { PATIENT_REASONS, STAFF_REASONS, type ReasonCategory } from '@clinicboard/contracts'
import { AppError } from '../common/errors'

export const SLOT_MINUTES = 30
export const MAX_DAYS_AHEAD = 60

export interface ClinicHours {
  open: string // 진료 시작 "09:00"
  close: string // 진료 종료 "18:00" (이 시간에 시작하는 예약은 없다)
  lunchStart: string
  lunchEnd: string
}

export interface Slot {
  doctorId: string
  date: string // YYYY-MM-DD
  time: string // HH:MM
}

export interface RescheduleInput {
  appointment: Slot & { status: string }
  target: Slot
  now: Date
  hours: ClinicHours
  /** 옮기려는 시간에 그 의사의 다른 예약이 있는가 */
  slotTaken: boolean
  /** 누가 옮기는가. 환자는 당일 변경이 막히고, 고를 수 있는 사유가 다르다. */
  actor: ActorType
  /** 변경 사유. 형식('기타'면 글 필수, 100자)은 계약(RescheduleReason)이 이미 검사했다. */
  reason: { category: ReasonCategory; text?: string }
}

export type ActorType = '환자' | '직원'

/** 행위자별로 고를 수 있는 사유 (docs/요구_예약변경.md) */
export const ALLOWED_REASONS: Record<ActorType, readonly ReasonCategory[]> = {
  환자: PATIENT_REASONS,
  직원: STAFF_REASONS,
}

export function toMinutes(time: string): number {
  const [h, m] = time.split(':').map(Number)
  return h * 60 + m
}

export function toDate(date: string, time: string): Date {
  return new Date(`${date}T${time}:00`)
}

export function isWeekend(date: string): boolean {
  const day = toDate(date, '00:00').getDay()
  return day === 0 || day === 6
}

/** 날짜만 놓고 센 날 수. 같은 날이면 0 */
export function daysBetween(from: Date, to: Date): number {
  const a = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  const b = new Date(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((b.getTime() - a.getTime()) / 86_400_000)
}

/** 그 시간이 진료 시간 안인가. 점심시간과 종료 시각은 진료 시간이 아니다. */
export function inHours(time: string, hours: ClinicHours): boolean {
  const t = toMinutes(time)
  if (t < toMinutes(hours.open) || t >= toMinutes(hours.close)) return false
  if (t >= toMinutes(hours.lunchStart) && t < toMinutes(hours.lunchEnd)) return false
  return true
}

/** 옮길 수 없으면 이유를 담아 던진다. 옮길 수 있으면 아무것도 돌려주지 않는다. */
export function checkReschedule(input: RescheduleInput): void {
  const { appointment, target, now, hours, slotTaken, actor, reason } = input

  if (appointment.status !== '예약됨') {
    throw new AppError(422, 'NOT_ACTIVE', `${appointment.status} 상태의 예약은 변경할 수 없습니다.`)
  }
  // 당일 제한을 사유 검사보다 먼저 본다. 환자에게는 "왜 안 되는지와 어떻게 하면 되는지"가 더 중요하다.
  if (actor === '환자' && daysBetween(now, toDate(appointment.date, '00:00')) === 0) {
    throw new AppError(422, 'SAME_DAY', '진료 당일에는 예약을 변경할 수 없습니다. 변경이 필요하면 의원에 전화해 주세요.')
  }
  if (!ALLOWED_REASONS[actor].includes(reason.category)) {
    throw new AppError(422, 'REASON_NOT_ALLOWED', `'${reason.category}'은(는) 고를 수 없는 변경 사유입니다.`)
  }
  if (
    target.doctorId === appointment.doctorId &&
    target.date === appointment.date &&
    target.time === appointment.time
  ) {
    throw new AppError(422, 'SAME_SLOT', '지금 예약과 같은 시간입니다.')
  }
  if (isWeekend(target.date)) {
    throw new AppError(422, 'CLOSED_DAY', '토요일과 일요일은 진료하지 않습니다.')
  }
  if (toMinutes(target.time) % SLOT_MINUTES !== 0) {
    throw new AppError(422, 'NOT_ON_SLOT', `예약은 ${SLOT_MINUTES}분 단위로 잡습니다.`)
  }
  if (!inHours(target.time, hours)) {
    throw new AppError(422, 'OUT_OF_HOURS', '진료 시간이 아닙니다.')
  }
  if (toDate(target.date, target.time).getTime() <= now.getTime()) {
    throw new AppError(422, 'PAST_TIME', '지난 시간으로는 옮길 수 없습니다.')
  }
  if (daysBetween(now, toDate(target.date, target.time)) > MAX_DAYS_AHEAD) {
    throw new AppError(422, 'TOO_FAR', `예약은 ${MAX_DAYS_AHEAD}일 뒤까지 잡을 수 있습니다.`)
  }
  if (slotTaken) {
    throw new AppError(422, 'SLOT_TAKEN', '그 시간에는 이미 다른 예약이 있습니다.')
  }
}
