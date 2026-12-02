// 예약 조회와 변경. 모든 조회는 의원(clinicId)으로 범위를 좁힌다.
// 다른 의원의 환자나 예약이 섞여 나가면 안 된다.
import type {
  Appointment, AppointmentChange, Clinic, Doctor, Patient, ReasonCategory, RescheduleReason,
} from '@clinicboard/contracts'
import { Inject, Injectable } from '@nestjs/common'
import { stamp } from '../common/clock'
import { notFound } from '../common/errors'
import { DB } from '../database/database.module'
import type { Db } from '../database/db'
import { maskPhone } from '../masking'
import { checkReschedule, inHours, SLOT_MINUTES, toDate, toMinutes, type ClinicHours } from '../rules/reschedule'

export interface Actor {
  type: '환자' | '직원'
  id: string
}

interface AppointmentRow {
  id: string; clinic_id: string; patient_id: string; patient_name: string; patient_phone: string
  doctor_id: string; doctor_name: string; date: string; time: string; status: Appointment['status']
}

const SELECT = `
  SELECT a.id, a.clinic_id, a.patient_id, p.name AS patient_name, p.phone AS patient_phone,
         a.doctor_id, d.name AS doctor_name, a.date, a.time, a.status
  FROM appointments a
  JOIN patients p ON p.id = a.patient_id
  JOIN doctors d ON d.id = a.doctor_id`

function view(row: AppointmentRow): Appointment {
  return {
    id: row.id, clinicId: row.clinic_id, patientId: row.patient_id, patientName: row.patient_name,
    patientPhone: maskPhone(row.patient_phone), doctorId: row.doctor_id, doctorName: row.doctor_name,
    date: row.date, time: row.time, status: row.status,
  }
}

/** 이력의 사유 열을 응답 형식으로. 사유 기능 이전의 이력은 null이다. */
function reasonOf(category: ReasonCategory | null, text: string | null): RescheduleReason | null {
  if (category === null) return null
  return text === null ? { category } : { category, text }
}

function hoursOf(clinic: Clinic): ClinicHours {
  return { open: clinic.open, close: clinic.close, lunchStart: clinic.lunchStart, lunchEnd: clinic.lunchEnd }
}

@Injectable()
export class AppointmentsService {
  constructor(@Inject(DB) private readonly db: Db) {}

  getClinic(key: { id: string } | { slug: string }): Clinic {
    const row = ('id' in key
      ? this.db.prepare('SELECT * FROM clinics WHERE id = ?').get(key.id)
      : this.db.prepare('SELECT * FROM clinics WHERE slug = ?').get(key.slug)) as Record<string, string> | undefined
    if (!row) throw notFound('의원')
    return {
      id: row.id, slug: row.slug, name: row.name, phone: row.phone,
      open: row.open, close: row.close, lunchStart: row.lunch_start, lunchEnd: row.lunch_end,
    }
  }

  listDoctors(clinicId: string): Doctor[] {
    return this.db.prepare('SELECT id, name, specialty FROM doctors WHERE clinic_id = ? ORDER BY id').all(clinicId) as unknown as Doctor[]
  }

  listByDate(clinicId: string, date: string): Appointment[] {
    const rows = this.db.prepare(`${SELECT} WHERE a.clinic_id = ? AND a.date = ? ORDER BY a.time, a.doctor_id`).all(clinicId, date)
    return (rows as unknown as AppointmentRow[]).map(view)
  }

  listByPatient(clinicId: string, patientId: string): Appointment[] {
    const rows = this.db.prepare(`${SELECT} WHERE a.clinic_id = ? AND a.patient_id = ? ORDER BY a.date DESC, a.time DESC`).all(clinicId, patientId)
    return (rows as unknown as AppointmentRow[]).map(view)
  }

  getAppointment(clinicId: string, id: string): Appointment {
    const row = this.db.prepare(`${SELECT} WHERE a.clinic_id = ? AND a.id = ?`).get(clinicId, id) as AppointmentRow | undefined
    if (!row) throw notFound('예약')
    return view(row)
  }

  listChanges(clinicId: string, appointmentId: string): AppointmentChange[] {
    const rows = this.db.prepare(`
      SELECT c.id, c.from_date, c.from_time, c.to_date, c.to_time, c.actor_type, c.at,
             c.reason_category, c.reason_text,
             COALESCE(s.name, p.name, c.actor_id) AS actor_name
      FROM appointment_changes c
      JOIN appointments a ON a.id = c.appointment_id AND a.clinic_id = ?
      LEFT JOIN staff s ON c.actor_type = '직원' AND s.id = c.actor_id AND s.clinic_id = a.clinic_id
      LEFT JOIN patients p ON c.actor_type = '환자' AND p.id = c.actor_id AND p.clinic_id = a.clinic_id
      WHERE c.appointment_id = ? ORDER BY c.id`).all(clinicId, appointmentId) as Record<string, string | number | null>[]
    return rows.map((r) => ({
      id: r.id as number, fromDate: r.from_date as string, fromTime: r.from_time as string,
      toDate: r.to_date as string, toTime: r.to_time as string,
      actorType: r.actor_type as '환자' | '직원', actorName: r.actor_name as string, at: r.at as string,
      reason: reasonOf(r.reason_category as ReasonCategory | null, r.reason_text as string | null),
    }))
  }

  searchPatients(clinicId: string, q: string): Patient[] {
    const like = `%${q.trim()}%`
    const rows = this.db.prepare(`
      SELECT id, name, birth_date, phone FROM patients
      WHERE clinic_id = ? AND (name LIKE ? OR id LIKE ? OR replace(phone, '-', '') LIKE ?)
      ORDER BY name, id LIMIT 50`).all(clinicId, like, like, like) as Record<string, string>[]
    return rows.map((r) => ({ id: r.id, name: r.name, birthDate: r.birth_date, phone: maskPhone(r.phone) }))
  }

  /** 그날 그 의사에게 비어 있는 시간 */
  freeSlots(clinicId: string, doctorId: string, date: string, now: Date): string[] {
    const clinic = this.getClinic({ id: clinicId })
    this.requireDoctor(clinicId, doctorId)
    const hours = hoursOf(clinic)
    const free: string[] = []
    for (let m = toMinutes(hours.open); m < toMinutes(hours.close); m += SLOT_MINUTES) {
      const time = `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
      if (!inHours(time, hours)) continue
      if (toDate(date, time).getTime() <= now.getTime()) continue
      if (this.isTaken(clinicId, doctorId, date, time)) continue
      free.push(time)
    }
    return free
  }

  /** 예약을 다른 시간으로 옮기고 변경 이력을 남긴다. */
  reschedule(
    clinicId: string, id: string, target: { doctorId?: string; date: string; time: string },
    reason: RescheduleReason, actor: Actor, now: Date,
  ): Appointment {
    const appt = this.getAppointment(clinicId, id)
    if (actor.type === '환자' && appt.patientId !== actor.id) throw notFound('예약')
    const doctorId = target.doctorId ?? appt.doctorId
    this.requireDoctor(clinicId, doctorId)

    checkReschedule({
      appointment: appt,
      target: { doctorId, date: target.date, time: target.time },
      now,
      hours: hoursOf(this.getClinic({ id: clinicId })),
      slotTaken: this.isTaken(clinicId, doctorId, target.date, target.time, id),
      actor: actor.type,
      reason,
    })

    // 직접 쓴 글은 '기타'일 때만 남긴다. 글자 수 제한(계약)과 같게 앞뒤 공백은 뺀다.
    const reasonText = reason.category === '기타' ? (reason.text ?? '').trim() : null

    this.db.exec('BEGIN')
    try {
      this.db.prepare('UPDATE appointments SET doctor_id = ?, date = ?, time = ? WHERE id = ? AND clinic_id = ?')
        .run(doctorId, target.date, target.time, id, clinicId)
      this.db.prepare(`
        INSERT INTO appointment_changes
          (appointment_id, from_doctor_id, from_date, from_time, to_doctor_id, to_date, to_time, actor_type, actor_id, at,
           reason_category, reason_text)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(id, appt.doctorId, appt.date, appt.time, doctorId, target.date, target.time, actor.type, actor.id, stamp(now),
        reason.category, reasonText)
      this.db.exec('COMMIT')
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
    return this.getAppointment(clinicId, id)
  }

  private requireDoctor(clinicId: string, doctorId: string) {
    const doctor = this.db.prepare('SELECT 1 FROM doctors WHERE id = ? AND clinic_id = ?').get(doctorId, clinicId)
    if (!doctor) throw notFound('의사')
  }

  private isTaken(clinicId: string, doctorId: string, date: string, time: string, exceptId = ''): boolean {
    const row = this.db.prepare(
      "SELECT 1 FROM appointments WHERE clinic_id = ? AND doctor_id = ? AND date = ? AND time = ? AND status = '예약됨' AND id != ?",
    ).get(clinicId, doctorId, date, time, exceptId)
    return row !== undefined
  }
}
