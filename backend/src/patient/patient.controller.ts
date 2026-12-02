// 환자가 쓰는 API. 본인 확인을 거친 환자가 자기 예약만 다룬다.
import { RescheduleRequest } from '@clinicboard/contracts'
import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import type { Request, Response } from 'express'
import { AppointmentsService } from '../appointments/appointments.service'
import { AuthService } from '../auth/auth.service'
import { CurrentSession, PatientGuard } from '../auth/guards'
import { SessionService, type PatientSession } from '../auth/session.service'
import { dateOf, now } from '../common/clock'
import { notFound } from '../common/errors'
import { ZodPipe } from '../common/zod.pipe'

@Controller('api/patient')
export class PatientController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Post('logout')
  @HttpCode(200)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.sessions.signOut(req, res, 'patient')
    return {}
  }

  @Get('me')
  @UseGuards(PatientGuard)
  me(@CurrentSession() s: PatientSession) {
    return {
      patient: this.auth.patientProfile(s.patientId),
      clinic: this.appointments.getClinic({ id: s.clinicId }),
      today: dateOf(now()),
    }
  }

  @Get('appointments')
  @UseGuards(PatientGuard)
  list(@CurrentSession() s: PatientSession) {
    return this.appointments.listByPatient(s.clinicId, s.patientId)
  }

  @Get('appointments/:id')
  @UseGuards(PatientGuard)
  detail(@CurrentSession() s: PatientSession, @Param('id') id: string) {
    const appointment = this.appointments.getAppointment(s.clinicId, id)
    if (appointment.patientId !== s.patientId) throw notFound('예약')
    return appointment
  }

  @Get('slots')
  @UseGuards(PatientGuard)
  slots(@CurrentSession() s: PatientSession, @Query('doctorId') doctorId: string, @Query('date') date: string) {
    return this.appointments.freeSlots(s.clinicId, String(doctorId), String(date), now())
  }

  @Post('appointments/:id/reschedule')
  @HttpCode(200)
  @UseGuards(PatientGuard)
  reschedule(
    @CurrentSession() s: PatientSession,
    @Param('id') id: string,
    @Body(new ZodPipe(RescheduleRequest)) body: RescheduleRequest,
  ) {
    // 환자는 의사를 바꾸지 못한다. 날짜와 시간만 옮긴다.
    const target = { date: body.date, time: body.time }
    return this.appointments.reschedule(s.clinicId, id, target, body.reason, { type: '환자', id: s.patientId }, now())
  }
}
