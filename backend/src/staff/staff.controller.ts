// 의원 직원이 쓰는 API. 로그인한 직원이 속한 의원의 자료만 다룬다.
import { RescheduleRequest, StaffLoginRequest } from '@clinicboard/contracts'
import { Body, Controller, Get, HttpCode, Param, Post, Query, Req, Res, UseGuards } from '@nestjs/common'
import type { Request, Response } from 'express'
import { AppointmentsService } from '../appointments/appointments.service'
import { AuthService } from '../auth/auth.service'
import { CurrentSession, StaffGuard } from '../auth/guards'
import { SessionService, type StaffSession } from '../auth/session.service'
import { dateOf, now, stamp } from '../common/clock'
import { ZodPipe } from '../common/zod.pipe'

@Controller('api/staff')
export class StaffController {
  constructor(
    private readonly appointments: AppointmentsService,
    private readonly auth: AuthService,
    private readonly sessions: SessionService,
  ) {}

  @Post('login')
  @HttpCode(200)
  login(@Body(new ZodPipe(StaffLoginRequest)) body: StaffLoginRequest, @Res({ passthrough: true }) res: Response) {
    const staff = this.auth.staffLogin(body)
    this.sessions.signIn(res, { kind: 'staff', staffId: staff.id, clinicId: staff.clinicId })
    return { id: staff.id, name: staff.name, role: staff.role }
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    this.sessions.signOut(req, res, 'staff')
    return {}
  }

  @Get('me')
  @UseGuards(StaffGuard)
  me(@CurrentSession() s: StaffSession) {
    return {
      staff: this.auth.staffProfile(s.staffId),
      clinic: this.appointments.getClinic({ id: s.clinicId }),
      doctors: this.appointments.listDoctors(s.clinicId),
      today: dateOf(now()),
      now: stamp(now()),
    }
  }

  @Get('appointments')
  @UseGuards(StaffGuard)
  list(@CurrentSession() s: StaffSession, @Query('date') date?: string) {
    const day = date || dateOf(now())
    return { date: day, appointments: this.appointments.listByDate(s.clinicId, day) }
  }

  @Get('appointments/:id')
  @UseGuards(StaffGuard)
  detail(@CurrentSession() s: StaffSession, @Param('id') id: string) {
    const appointment = this.appointments.getAppointment(s.clinicId, id)
    return { appointment, changes: this.appointments.listChanges(s.clinicId, appointment.id) }
  }

  @Post('appointments/:id/reschedule')
  @HttpCode(200)
  @UseGuards(StaffGuard)
  reschedule(
    @CurrentSession() s: StaffSession,
    @Param('id') id: string,
    @Body(new ZodPipe(RescheduleRequest)) body: RescheduleRequest,
  ) {
    const target = { doctorId: body.doctorId, date: body.date, time: body.time }
    return this.appointments.reschedule(s.clinicId, id, target, body.reason, { type: '직원', id: s.staffId }, now())
  }

  @Get('slots')
  @UseGuards(StaffGuard)
  slots(@CurrentSession() s: StaffSession, @Query('doctorId') doctorId: string, @Query('date') date: string) {
    return this.appointments.freeSlots(s.clinicId, String(doctorId), String(date), now())
  }

  @Get('patients')
  @UseGuards(StaffGuard)
  patients(@CurrentSession() s: StaffSession, @Query('q') q?: string) {
    return this.appointments.searchPatients(s.clinicId, q ?? '')
  }
}
