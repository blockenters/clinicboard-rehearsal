import { Module } from '@nestjs/common'
import { AuthService } from './auth.service'
import { PatientGuard, StaffGuard } from './guards'
import { SessionService } from './session.service'

@Module({
  providers: [AuthService, SessionService, StaffGuard, PatientGuard],
  exports: [AuthService, SessionService, StaffGuard, PatientGuard],
})
export class AuthModule {}
