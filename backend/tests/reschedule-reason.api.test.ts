// docs/요구_예약변경.md — 환자·직원 예약 변경 API의 사유·당일 제한·변경 이력.
// 막힌 경우에는 예약과 변경 이력이 둘 다 그대로인지도 본다.
import { AppointmentChange, ErrorResponse, RescheduleErrorCode } from '@clinicboard/contracts'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import type { Db } from '../src/database/db'
import { testApp } from './helpers'

const TODAY = '2027-03-08' // 테스트 서버의 '지금'(2027-03-08 09:00)의 날짜

/** helpers의 기본 자료에 이 파일에서만 쓰는 예약을 더한다. A9: 오늘 예약, A8: 취소된 예약 (둘 다 환자하나) */
async function setup() {
  const { app, db } = await testApp()
  const add = db.prepare('INSERT INTO appointments (id, clinic_id, patient_id, doctor_id, date, time, status) VALUES (?,?,?,?,?,?,?)')
  add.run('A9', 'C1', 'P1', 'D1', TODAY, '15:00', '예약됨')
  add.run('A8', 'C1', 'P1', 'D1', '2027-03-11', '10:00', '취소')
  const staff = request.agent(app)
  await staff.post('/api/staff/login').send({ email: 'desk@alpha.example', password: 'pw' }).expect(200)
  const patient = request.agent(app)
  await patient.post('/api/clinics/alpha/verify').send({ name: '환자하나', birth: '900514', phoneLast4: '2222' }).expect(200)
  return { db, staff, patient }
}

function snapshot(db: Db, id: string) {
  const appt = db.prepare('SELECT doctor_id, date, time, status FROM appointments WHERE id = ?').get(id)
  const changes = db.prepare('SELECT COUNT(*) AS n FROM appointment_changes WHERE appointment_id = ?').get(id) as { n: number }
  return { appt: { ...appt }, changes: changes.n }
}

/** 요청이 막히고, 예약과 이력이 그대로인지 본다. */
async function expectBlocked(db: Db, id: string, send: () => PromiseLike<request.Response>, status: number, code: string) {
  const before = snapshot(db, id)
  const res = await send()
  expect(res.status, JSON.stringify(res.body)).toBe(status)
  expect(ErrorResponse.parse(res.body).error.code).toBe(code)
  expect(snapshot(db, id)).toEqual(before)
  return res
}

const patientPath = (id: string) => `/api/patient/appointments/${id}/reschedule`
const staffPath = (id: string) => `/api/staff/appointments/${id}/reschedule`

describe('시나리오 1: 환자는 진료일이 오늘인 예약을 옮기지 못한다', () => {
  it('환자가 오늘 예약을 오늘 다른 시간으로 옮기면 422 SAME_DAY, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A9', () => patient.post(patientPath('A9')).send({ date: TODAY, time: '16:00', reason: { category: '개인 일정' } }), 422, 'SAME_DAY')
  })

  it('환자가 오늘 예약을 다른 날로 옮겨도 422 SAME_DAY, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A9', () => patient.post(patientPath('A9')).send({ date: '2027-03-09', time: '15:00', reason: { category: '개인 일정' } }), 422, 'SAME_DAY')
  })
})

describe('시나리오 2: 직원은 진료일이 오늘인 예약도 옮길 수 있다', () => {
  it('직원은 오늘 예약을 오늘 다른 시간으로 옮긴다', async () => {
    const { staff } = await setup()
    const res = await staff.post(staffPath('A9')).send({ date: TODAY, time: '16:00', reason: { category: '환자 전화 요청' } }).expect(200)
    expect(res.body.time).toBe('16:00')
  })

  it('직원은 오늘 예약을 다른 날로 옮긴다', async () => {
    const { staff } = await setup()
    const res = await staff.post(staffPath('A9')).send({ date: '2027-03-09', time: '15:00', reason: { category: '환자 전화 요청' } }).expect(200)
    expect(res.body.date).toBe('2027-03-09')
  })
})

describe('시나리오 3: 사유 없이 옮기면 막힌다', () => {
  it('환자가 사유 없이 옮기면 400 BAD_REQUEST, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A1', () => patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00' }), 400, 'BAD_REQUEST')
  })

  it('직원이 사유 없이 옮기면 400 BAD_REQUEST, 예약·이력 그대로', async () => {
    const { db, staff } = await setup()
    await expectBlocked(db, 'A1', () => staff.post(staffPath('A1')).send({ date: '2027-03-11', time: '15:00' }), 400, 'BAD_REQUEST')
  })
})

describe("시나리오 4: '기타' 사유는 직접 쓴 글이 있어야 하고 100자까지다", () => {
  it("'기타'를 고르고 공백만 쓰면 400 BAD_REQUEST, 예약·이력 그대로", async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A1', () => patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '기타', text: '   ' } }), 400, 'BAD_REQUEST')
  })

  it("'기타'를 고르고 아무것도 안 쓰면 400 BAD_REQUEST", async () => {
    const { db, staff } = await setup()
    await expectBlocked(db, 'A1', () => staff.post(staffPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '기타' } }), 400, 'BAD_REQUEST')
  })

  it('직접 쓴 사유가 101자면 400 BAD_REQUEST, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A1', () => patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '기타', text: '가'.repeat(101) } }), 400, 'BAD_REQUEST')
  })

  it('직접 쓴 사유가 100자면 옮겨지고, 그 글이 이력에 그대로 남는다', async () => {
    const { patient, staff } = await setup()
    const text = '가'.repeat(100)
    await patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '기타', text } }).expect(200)
    const detail = await staff.get('/api/staff/appointments/A1').expect(200)
    expect(detail.body.changes[0].reason).toEqual({ category: '기타', text })
  })
})

describe('시나리오 5: 환자는 직원용 사유를 고르지 못한다', () => {
  it('환자가 의사 일정을 고르면 422 REASON_NOT_ALLOWED, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A1', () => patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '의사 일정' } }), 422, 'REASON_NOT_ALLOWED')
  })

  it('직원은 의사 일정을 골라 옮길 수 있다', async () => {
    const { staff } = await setup()
    await staff.post(staffPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '의사 일정' } }).expect(200)
  })
})

describe('시나리오 6: 취소된 예약은 사유가 있어도 옮기지 못한다', () => {
  it('환자가 사유를 골라도 422 NOT_ACTIVE, 예약·이력 그대로', async () => {
    const { db, patient } = await setup()
    await expectBlocked(db, 'A8', () => patient.post(patientPath('A8')).send({ date: '2027-03-12', time: '15:00', reason: { category: '개인 일정' } }), 422, 'NOT_ACTIVE')
  })

  it('직원이 사유를 골라도 422 NOT_ACTIVE, 예약·이력 그대로', async () => {
    const { db, staff } = await setup()
    await expectBlocked(db, 'A8', () => staff.post(staffPath('A8')).send({ date: '2027-03-12', time: '15:00', reason: { category: '환자 전화 요청' } }), 422, 'NOT_ACTIVE')
  })
})

describe('시나리오 7: 사유는 변경 이력에 남고 직원 상세에 보인다', () => {
  it('직원이 고른 사유가 직원 상세의 변경 이력에 보인다', async () => {
    const { staff } = await setup()
    await staff.post(staffPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '환자 전화 요청' } }).expect(200)
    const detail = await staff.get('/api/staff/appointments/A1').expect(200)
    const changes = AppointmentChange.array().parse(detail.body.changes)
    expect(changes).toHaveLength(1)
    expect(changes[0].reason).toEqual({ category: '환자 전화 요청' })
  })

  it("환자가 '기타'로 직접 쓴 사유가 직원 상세의 변경 이력에 보인다", async () => {
    const { patient, staff } = await setup()
    await patient.post(patientPath('A1')).send({ date: '2027-03-11', time: '15:00', reason: { category: '기타', text: '출장 일정이 생겼어요' } }).expect(200)
    const detail = await staff.get('/api/staff/appointments/A1').expect(200)
    const changes = AppointmentChange.array().parse(detail.body.changes)
    expect(changes[0]).toMatchObject({ actorType: '환자', reason: { category: '기타', text: '출장 일정이 생겼어요' } })
  })

  it('사유가 없는 예전 이력은 reason이 null로 나온다', async () => {
    const { db, staff } = await setup()
    // 사유 기능 이전에 쌓인 이력: 사유 열을 채우지 않고 넣는다.
    db.prepare(`
      INSERT INTO appointment_changes
        (appointment_id, from_doctor_id, from_date, from_time, to_doctor_id, to_date, to_time, actor_type, actor_id, at)
      VALUES ('A2','D1','2027-03-09','11:00','D1','2027-03-10','11:00','직원','S1','2027-03-01 10:00:00')`).run()
    const detail = await staff.get('/api/staff/appointments/A2').expect(200)
    const changes = AppointmentChange.array().parse(detail.body.changes)
    expect(changes[0].reason).toBeNull()
  })
})

describe('시나리오 8: 당일이라 막히면 환자에게 이유를 알릴 코드가 온다', () => {
  it('당일 변경 오류는 계약의 오류 코드(SAME_DAY)와 안내 문장을 담는다', async () => {
    const { db, patient } = await setup()
    const res = await expectBlocked(db, 'A9', () => patient.post(patientPath('A9')).send({ date: '2027-03-09', time: '15:00', reason: { category: '개인 일정' } }), 422, 'SAME_DAY')
    const { error } = ErrorResponse.parse(res.body)
    expect(RescheduleErrorCode.options).toContain(error.code)
    expect(error.message).toContain('당일')
  })
})
