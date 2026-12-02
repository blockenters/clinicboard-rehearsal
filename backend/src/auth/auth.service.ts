// 직원 로그인과 환자 본인 확인.
import type { PatientVerifyRequest, StaffLoginRequest } from '@clinicboard/contracts'
import { Inject, Injectable } from '@nestjs/common'
import { AppError } from '../common/errors'
import { DB } from '../database/database.module'
import type { Db } from '../database/db'

@Injectable()
export class AuthService {
  constructor(@Inject(DB) private readonly db: Db) {}

  staffLogin(body: StaffLoginRequest) {
    const row = this.db.prepare('SELECT * FROM staff WHERE email = ?').get(body.email.trim().toLowerCase()) as
      | Record<string, string>
      | undefined
    if (!row || row.password !== body.password) {
      throw new AppError(401, 'BAD_LOGIN', '이메일 또는 비밀번호가 맞지 않습니다.')
    }
    return { id: row.id, name: row.name, role: row.role, clinicId: row.clinic_id }
  }

  staffProfile(staffId: string) {
    return this.db.prepare('SELECT id, name, role FROM staff WHERE id = ?').get(staffId) as Record<string, string>
  }

  /** 이름, 생년월일 6자리, 전화번호 뒤 4자리가 모두 맞는 환자를 찾는다. */
  verifyPatient(clinicId: string, body: PatientVerifyRequest) {
    const rows = this.db
      .prepare('SELECT * FROM patients WHERE clinic_id = ? AND name = ?')
      .all(clinicId, body.name.trim()) as Record<string, string>[]
    const found = rows.find((p) => {
      const birth6 = p.birth_date.slice(2).replaceAll('-', '')
      return birth6 === body.birth && p.phone.endsWith(body.phoneLast4)
    })
    if (!found) throw new AppError(401, 'NOT_VERIFIED', '입력한 정보와 맞는 환자를 찾지 못했습니다.')
    return { id: found.id, name: found.name }
  }

  patientProfile(patientId: string) {
    return this.db.prepare('SELECT id, name FROM patients WHERE id = ?').get(patientId) as Record<string, string>
  }
}
