// 프론트엔드와 백엔드가 주고받는 요청·응답의 형식.
// 백엔드는 이 형식으로 요청을 검사하고, 프론트엔드는 이 형식의 타입으로 응답을 읽는다.
import { z } from 'zod'

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '날짜는 YYYY-MM-DD 형식입니다.')
const time = z.string().regex(/^\d{2}:\d{2}$/, '시간은 HH:MM 형식입니다.')

export const AppointmentStatus = z.enum(['예약됨', '진료완료', '취소', '미방문'])

/** 예약 한 건. 전화번호는 가운데 자리를 가린 값이다. */
export const Appointment = z.object({
  id: z.string(),
  clinicId: z.string(),
  patientId: z.string(),
  patientName: z.string(),
  patientPhone: z.string(),
  doctorId: z.string(),
  doctorName: z.string(),
  date,
  time,
  status: AppointmentStatus,
})
export type Appointment = z.infer<typeof Appointment>

/** 환자가 고를 수 있는 변경 사유 (docs/요구_예약변경.md) */
export const PATIENT_REASONS = ['개인 일정', '증상 변화', '기타'] as const
/** 직원이 고를 수 있는 변경 사유 (docs/요구_예약변경.md) */
export const STAFF_REASONS = ['환자 전화 요청', '의사 일정', '기타'] as const
/** '기타'를 골랐을 때 직접 쓰는 사유의 최대 글자 수 (앞뒤 공백을 뺀 길이) */
export const REASON_TEXT_MAX = 100

export const ReasonCategory = z.enum(['개인 일정', '증상 변화', '환자 전화 요청', '의사 일정', '기타'])
export type ReasonCategory = z.infer<typeof ReasonCategory>

/**
 * 예약 변경 사유. 목록에서 고르고, '기타'면 text에 직접 쓴다.
 * 누가 어느 사유를 고를 수 있는지는 업무 규칙(backend/src/rules)이 판단한다.
 */
export const RescheduleReason = z
  .object({
    category: ReasonCategory,
    text: z.string().optional(),
  })
  .refine((r) => r.category !== '기타' || (r.text ?? '').trim().length > 0, {
    message: "'기타'를 고르면 사유를 직접 써 주세요.",
    path: ['text'],
  })
  .refine((r) => (r.text ?? '').trim().length <= REASON_TEXT_MAX, {
    message: `사유는 ${REASON_TEXT_MAX}자까지 쓸 수 있습니다.`,
    path: ['text'],
  })
export type RescheduleReason = z.infer<typeof RescheduleReason>

/** 예약 변경 요청. 사유는 환자·직원 모두 반드시 보낸다. doctorId는 직원만 쓴다. */
export const RescheduleRequest = z.object({
  doctorId: z.string().optional(),
  date,
  time,
  reason: RescheduleReason,
})
export type RescheduleRequest = z.infer<typeof RescheduleRequest>

/** 예약 변경이 업무 규칙에 걸렸을 때의 오류 code (HTTP 422). 형식 오류는 BAD_REQUEST(400)이다. */
export const RescheduleErrorCode = z.enum([
  'NOT_ACTIVE',
  'SAME_SLOT',
  'CLOSED_DAY',
  'NOT_ON_SLOT',
  'OUT_OF_HOURS',
  'PAST_TIME',
  'TOO_FAR',
  'SLOT_TAKEN',
  /** 환자가 진료일이 오늘인 예약을 옮기려 함 */
  'SAME_DAY',
  /** 행위자가 고를 수 없는 사유 (예: 환자가 '의사 일정') */
  'REASON_NOT_ALLOWED',
])
export type RescheduleErrorCode = z.infer<typeof RescheduleErrorCode>

/** 예약 변경 이력 한 줄 */
export const AppointmentChange = z.object({
  id: z.number(),
  fromDate: date,
  fromTime: time,
  toDate: date,
  toTime: time,
  actorType: z.enum(['환자', '직원']),
  actorName: z.string(),
  at: z.string(),
  /** 사유 기능 이전의 이력은 null (직원 화면에 "기록 없음") */
  reason: RescheduleReason.nullable(),
})
export type AppointmentChange = z.infer<typeof AppointmentChange>

/** 요청을 처리하지 못했을 때의 응답. code로 구분하고 message를 화면에 보여 준다. */
export const ErrorResponse = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
  }),
})
export type ErrorResponse = z.infer<typeof ErrorResponse>

export const StaffLoginRequest = z.object({
  email: z.string().min(1),
  password: z.string().min(1),
})
export type StaffLoginRequest = z.infer<typeof StaffLoginRequest>

/** 환자 본인 확인 요청 */
export const PatientVerifyRequest = z.object({
  name: z.string().min(1),
  birth: z.string().regex(/^\d{6}$/, '생년월일은 숫자 6자리입니다.'),
  phoneLast4: z.string().regex(/^\d{4}$/, '전화번호 뒤 4자리를 넣어 주세요.'),
})
export type PatientVerifyRequest = z.infer<typeof PatientVerifyRequest>

export const Clinic = z.object({
  id: z.string(),
  slug: z.string(),
  name: z.string(),
  phone: z.string(),
  open: time,
  close: time,
  lunchStart: time,
  lunchEnd: time,
})
export type Clinic = z.infer<typeof Clinic>

export const Doctor = z.object({ id: z.string(), name: z.string(), specialty: z.string() })
export type Doctor = z.infer<typeof Doctor>

export const Patient = z.object({
  id: z.string(),
  name: z.string(),
  birthDate: date,
  phone: z.string(),
})
export type Patient = z.infer<typeof Patient>
