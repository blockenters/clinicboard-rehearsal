import { Module } from '@nestjs/common'
import { AppointmentsModule } from '../appointments/appointments.module'
import { AuthModule } from '../auth/auth.module'
import { StaffController } from './staff.controller'

@Module({
  imports: [AppointmentsModule, AuthModule],
  controllers: [StaffController],
})
export class StaffModule {}
