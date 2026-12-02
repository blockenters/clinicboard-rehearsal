// 로그인 상태. 쿠키에는 무작위 값만 두고, 누구인지는 서버 메모리에 둔다(서버를 끄면 사라진다).
import { randomBytes } from 'node:crypto'
import { Injectable } from '@nestjs/common'
import type { Request, Response } from 'express'
import { unauthorized } from '../common/errors'

export interface StaffSession { kind: 'staff'; staffId: string; clinicId: string }
export interface PatientSession { kind: 'patient'; patientId: string; clinicId: string }
export type Session = StaffSession | PatientSession

const COOKIE = { staff: 'cb_staff', patient: 'cb_patient' } as const

function readCookie(req: Request, name: string): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [k, v] = part.trim().split('=')
    if (k === name) return v
  }
}

@Injectable()
export class SessionService {
  private readonly sessions = new Map<string, Session>()

  signIn(res: Response, session: Session) {
    const id = randomBytes(24).toString('hex')
    this.sessions.set(id, session)
    res.cookie(COOKIE[session.kind], id, { httpOnly: true, sameSite: 'lax' })
  }

  signOut(req: Request, res: Response, kind: Session['kind']) {
    const id = readCookie(req, COOKIE[kind])
    if (id) this.sessions.delete(id)
    res.clearCookie(COOKIE[kind])
  }

  requireStaff(req: Request): StaffSession {
    const s = this.sessions.get(readCookie(req, COOKIE.staff) ?? '')
    if (s?.kind !== 'staff') throw unauthorized()
    return s
  }

  requirePatient(req: Request): PatientSession {
    const s = this.sessions.get(readCookie(req, COOKIE.patient) ?? '')
    if (s?.kind !== 'patient') throw unauthorized()
    return s
  }
}
