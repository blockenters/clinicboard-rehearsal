// 데이터를 처음 상태로 되돌린다.  npm run db:reset
import { DB_PATH, resetDb } from './db'

resetDb().close()
console.log(`처음 상태로 되돌렸습니다: ${DB_PATH}`)
