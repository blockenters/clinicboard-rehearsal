import { Module } from '@nestjs/common'
import { AppointmentsModule } from '../appointments/appointments.module'
import { AuthModule } from '../auth/auth.module'
import { ClinicsController } from './clinics.controller'
import { PatientController } from './patient.controller'

@Module({
  imports: [AppointmentsModule, AuthModule],
  controllers: [ClinicsController, PatientController],
})
export class PatientModule {}
