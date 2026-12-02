// 사유 열이 생기기 전에 만든 DB 파일을 열 때, 사유 열을 더하고 예전 이력은 사유를 NULL로 둔다.
import { DatabaseSync } from 'node:sqlite'
import { describe, expect, it } from 'vitest'
import { migrate } from '../src/database/db'

function oldDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(`
    CREATE TABLE appointment_changes (
      id INTEGER PRIMARY KEY AUTOINCREMENT, appointment_id TEXT NOT NULL,
      from_doctor_id TEXT NOT NULL, from_date TEXT NOT NULL, from_time TEXT NOT NULL,
      to_doctor_id TEXT NOT NULL, to_date TEXT NOT NULL, to_time TEXT NOT NULL,
      actor_type TEXT NOT NULL, actor_id TEXT NOT NULL, at TEXT NOT NULL
    );
    INSERT INTO appointment_changes
      (appointment_id, from_doctor_id, from_date, from_time, to_doctor_id, to_date, to_time, actor_type, actor_id, at)
    VALUES ('A1','D1','2027-03-09','11:00','D1','2027-03-10','11:00','직원','S1','2027-03-01 10:00:00');`)
  return db
}

describe('예전 DB 파일 마이그레이션', () => {
  it('사유 열을 더하고 예전 이력의 사유는 NULL로 둔다', () => {
    const db = migrate(oldDb())
    const row = db.prepare('SELECT reason_category, reason_text FROM appointment_changes').get()
    expect({ ...row }).toEqual({ reason_category: null, reason_text: null })
  })

  it('두 번 열어도 오류 없이 그대로다', () => {
    const db = migrate(migrate(oldDb()))
    const cols = (db.prepare('PRAGMA table_info(appointment_changes)').all() as { name: string }[]).map((c) => c.name)
    expect(cols.filter((c) => c.startsWith('reason_'))).toEqual(['reason_category', 'reason_text'])
  })
})
