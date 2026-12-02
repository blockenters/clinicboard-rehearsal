import { Module } from '@nestjs/common'
import { APP_FILTER } from '@nestjs/core'
import { ErrorFilter } from './common/error.filter'
import { DatabaseModule } from './database/database.module'
import { PatientModule } from './patient/patient.module'
import { StaffModule } from './staff/staff.module'

@Module({
  imports: [DatabaseModule, StaffModule, PatientModule],
  providers: [{ provide: APP_FILTER, useClass: ErrorFilter }],
})
export class AppModule {}
