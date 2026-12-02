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

/** 예약 변경 요청 */
export const RescheduleRequest = z.object({
  doctorId: z.string().optional(),
  date,
  time,
})
export type RescheduleRequest = z.infer<typeof RescheduleRequest>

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
