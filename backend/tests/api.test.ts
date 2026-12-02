import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { maskName, maskPhone } from '../src/masking'
import { testApp } from './helpers'

async function staffAgent(email = 'desk@alpha.example') {
  const { app, db } = await testApp()
  const agent = request.agent(app)
  await agent.post('/api/staff/login').send({ email, password: 'pw' }).expect(200)
  return { agent, db }
}

async function patientAgent() {
  const { app, db } = await testApp()
  const agent = request.agent(app)
  await agent.post('/api/clinics/alpha/verify').send({ name: '환자하나', birth: '900514', phoneLast4: '2222' }).expect(200)
  return { agent, db }
}

describe('직원 API', () => {
  it('로그인하지 않으면 예약을 볼 수 없다', async () => {
    const { app } = await testApp()
    await request(app).get('/api/staff/appointments').expect(401)
  })

  it('비밀번호가 틀리면 로그인되지 않는다', async () => {
    const { app } = await testApp()
    await request(app).post('/api/staff/login').send({ email: 'desk@alpha.example', password: 'x' }).expect(401)
  })

  it('그날의 예약 목록을 본다', async () => {
    const { agent } = await staffAgent()
    const res = await agent.get('/api/staff/appointments?date=2027-03-10').expect(200)
    expect(res.body.appointments).toHaveLength(2)
  })

  it('예약을 다른 시간으로 옮긴다', async () => {
    const { agent } = await staffAgent()
    const res = await agent.post('/api/staff/appointments/A1/reschedule').send({ date: '2027-03-11', time: '15:00', reason: { category: '환자 전화 요청' } }).expect(200)
    expect(res.body.time).toBe('15:00')
    const detail = await agent.get('/api/staff/appointments/A1').expect(200)
    expect(detail.body.changes).toHaveLength(1)
  })

  it('이미 예약이 있는 시간으로는 옮기지 못한다', async () => {
    const { agent } = await staffAgent()
    await agent.post('/api/staff/appointments/A1/reschedule').send({ date: '2027-03-10', time: '11:00', reason: { category: '환자 전화 요청' } }).expect(422)
  })

  it('다른 의원의 예약은 보이지 않는다', async () => {
    const { agent } = await staffAgent()
    await agent.get('/api/staff/appointments/A4').expect(404)
  })

  it('빈 시간을 본다', async () => {
    const { agent } = await staffAgent()
    const res = await agent.get('/api/staff/slots?doctorId=D1&date=2027-03-10').expect(200)
    expect(res.body).not.toContain('10:00')
  })

  it('환자를 찾는다', async () => {
    const { agent } = await staffAgent()
    const res = await agent.get('/api/staff/patients?q=환자').expect(200)
    expect(res.body).toHaveLength(2)
  })
})

describe('환자 API', () => {
  it('본인 확인이 틀리면 들어가지 못한다', async () => {
    const { app } = await testApp()
    await request(app).post('/api/clinics/alpha/verify').send({ name: '환자하나', birth: '900514', phoneLast4: '0000' }).expect(401)
  })

  it('내 예약을 본다', async () => {
    const { agent } = await patientAgent()
    const res = await agent.get('/api/patient/appointments').expect(200)
    expect(res.body).toHaveLength(2)
  })

  it('내 예약을 다른 시간으로 옮긴다', async () => {
    const { agent } = await patientAgent()
    await agent.post('/api/patient/appointments/A1/reschedule').send({ date: '2027-03-11', time: '15:00', reason: { category: '개인 일정' } }).expect(200)
  })

  it('남의 예약은 옮기지 못한다', async () => {
    const { agent } = await patientAgent()
    await agent.post('/api/patient/appointments/A2/reschedule').send({ date: '2027-03-11', time: '15:00', reason: { category: '개인 일정' } }).expect(404)
  })
})

describe('가리기', () => {
  it('전화번호 가운데를 가린다', () => {
    expect(maskPhone('010-1234-5678')).toBe('010-****-5678')
  })

  it('이름 가운데를 가린다', () => {
    expect(maskName('홍길동')).toBe('홍*동')
  })
})
