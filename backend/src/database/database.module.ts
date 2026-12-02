import { Global, Module } from '@nestjs/common'
import { openDb } from './db'

/** DB 연결을 주입받을 때 쓰는 이름. 서비스에서 @Inject(DB)로 받는다. */
export const DB = Symbol('DB')

@Global()
@Module({
  providers: [{ provide: DB, useFactory: () => openDb() }],
  exports: [DB],
})
export class DatabaseModule {}
