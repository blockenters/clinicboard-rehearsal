// 의원의 예약 조회 페이지가 쓰는 API. 로그인 없이 부른다.
import { PatientVerifyRequest } from '@clinicboard/contracts'
import { Body, Controller, Get, HttpCode, Param, Post, Res } from '@nestjs/common'
import type { Response } from 'express'
import { AppointmentsService } from '../appointments/appointments.service'
import { AuthService } from '../auth/auth.service'
import { SessionService } from '../auth/session.service'
import { ZodPipe } from '../common/zod.pipe'

@Controller('api/clinics')
export class ClinicsController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Get(':slug')
  clinic(@Param('slug') slug: string) {
    return this.appointments.getClinic({ slug })
  }

  /** 본인 확인. 맞으면 환자로 로그인된다. */
  @Post(':slug/verify')
  @HttpCode(200)
  verify(
    @Param('slug') slug: string,
    @Body(new ZodPipe(PatientVerifyRequest)) body: PatientVerifyRequest,
    @Res({ passthrough: true }) res: Response,
  ) {
    const clinic = this.appointments.getClinic({ slug })
    const patient = this.auth.verifyPatient(clinic.id, body)
    this.sessions.signIn(res, { kind: 'patient', patientId: patient.id, clinicId: clinic.id })
    return patient
  }
}
