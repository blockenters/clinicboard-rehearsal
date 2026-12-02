// 테스트용 작은 DB. data/ 폴더를 읽지 않고 메모리에 만든다.
import { Test } from '@nestjs/testing'
import { AppModule } from '../src/app.module'
import { DB } from '../src/database/database.module'
import { createDb, type Seed } from '../src/database/db'

export const NOW = new Date('2027-03-08T09:00:00') // 월요일 오전 9시

export const seed: Seed = {
  clinics: [
    { id: 'C1', slug: 'alpha', name: '가나의원', phone: '02-0000-0001', open: '09:00', close: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
    { id: 'C2', slug: 'beta', name: '다라의원', phone: '02-0000-0002', open: '09:00', close: '18:00', lunch_start: '13:00', lunch_end: '14:00' },
  ],
  doctors: [
    { id: 'D1', clinic_id: 'C1', name: '의사하나', specialty: '내과' },
    { id: 'D2', clinic_id: 'C2', name: '의사둘', specialty: '내과' },
  ],
  staff: [
    { id: 'S1', clinic_id: 'C1', name: '직원하나', email: 'desk@alpha.example', password: 'pw', role: '접수' },
    { id: 'S2', clinic_id: 'C2', name: '직원둘', email: 'desk@beta.example', password: 'pw', role: '접수' },
  ],
  patients: [
    { id: 'P1', clinic_id: 'C1', name: '환자하나', birth_date: '1990-05-14', phone: '010-0111-2222' },
    { id: 'P2', clinic_id: 'C1', name: '환자둘', birth_date: '1985-01-02', phone: '010-0333-4444' },
    { id: 'P3', clinic_id: 'C2', name: '환자셋', birth_date: '1970-07-07', phone: '010-0555-6666' },
  ],
  appointments: [
    { id: 'A1', clinic_id: 'C1', patient_id: 'P1', doctor_id: 'D1', date: '2027-03-10', time: '10:00', status: '예약됨' },
    { id: 'A2', clinic_id: 'C1', patient_id: 'P2', doctor_id: 'D1', date: '2027-03-10', time: '11:00', status: '예약됨' },
    { id: 'A3', clinic_id: 'C1', patient_id: 'P1', doctor_id: 'D1', date: '2027-03-02', time: '10:00', status: '진료완료' },
    { id: 'A4', clinic_id: 'C2', patient_id: 'P3', doctor_id: 'D2', date: '2027-03-10', time: '10:00', status: '예약됨' },
  ],
}

/** 테스트용 DB를 끼운 앱. app은 supertest에 그대로 넘긴다. */
export async function testApp() {
  const db = createDb(seed)
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).overrideProvider(DB).useValue(db).compile()
  const nest = moduleRef.createNestApplication({ logger: false })
  await nest.init()
  return { db, app: nest.getHttpServer() }
}
