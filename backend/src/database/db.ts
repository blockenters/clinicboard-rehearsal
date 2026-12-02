// SQLite 연결과 테이블 정의. Node.js에 들어 있는 node:sqlite를 쓴다.
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { DatabaseSync } from 'node:sqlite'

export type Db = DatabaseSync

const ROOT = join(__dirname, '..', '..', '..')
export const DB_PATH = join(ROOT, 'backend', 'var', 'clinicboard.db')
const SEED_DIR = join(ROOT, 'data', 'seed')

const SCHEMA = `
CREATE TABLE clinics (
  id TEXT PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL,
  open TEXT NOT NULL, close TEXT NOT NULL, lunch_start TEXT NOT NULL, lunch_end TEXT NOT NULL
);
CREATE TABLE doctors (
  id TEXT PRIMARY KEY, clinic_id TEXT NOT NULL REFERENCES clinics(id), name TEXT NOT NULL, specialty TEXT NOT NULL
);
CREATE TABLE staff (
  id TEXT PRIMARY KEY, clinic_id TEXT NOT NULL REFERENCES clinics(id), name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL, password TEXT NOT NULL, role TEXT NOT NULL
);
CREATE TABLE patients (
  id TEXT PRIMARY KEY, clinic_id TEXT NOT NULL REFERENCES clinics(id), name TEXT NOT NULL,
  birth_date TEXT NOT NULL, phone TEXT NOT NULL
);
CREATE TABLE appointments (
  id TEXT PRIMARY KEY, clinic_id TEXT NOT NULL REFERENCES clinics(id),
  patient_id TEXT NOT NULL REFERENCES patients(id), doctor_id TEXT NOT NULL REFERENCES doctors(id),
  date TEXT NOT NULL, time TEXT NOT NULL, status TEXT NOT NULL
);
CREATE UNIQUE INDEX one_per_slot ON appointments (doctor_id, date, time) WHERE status = '예약됨';
CREATE TABLE appointment_changes (
  id INTEGER PRIMARY KEY AUTOINCREMENT, appointment_id TEXT NOT NULL REFERENCES appointments(id),
  from_doctor_id TEXT NOT NULL, from_date TEXT NOT NULL, from_time TEXT NOT NULL,
  to_doctor_id TEXT NOT NULL, to_date TEXT NOT NULL, to_time TEXT NOT NULL,
  actor_type TEXT NOT NULL, actor_id TEXT NOT NULL, at TEXT NOT NULL,
  reason_category TEXT, reason_text TEXT
);
`

/**
 * 사유 열이 생기기 전에 만든 DB 파일에 사유 열을 더한다.
 * 열은 NULL을 허용하므로 예전 이력은 사유가 NULL(직원 화면의 "기록 없음")로 남는다.
 */
export function migrate(db: Db): Db {
  const cols = (db.prepare('PRAGMA table_info(appointment_changes)').all() as { name: string }[]).map((c) => c.name)
  if (!cols.includes('reason_category')) db.exec('ALTER TABLE appointment_changes ADD COLUMN reason_category TEXT')
  if (!cols.includes('reason_text')) db.exec('ALTER TABLE appointment_changes ADD COLUMN reason_text TEXT')
  return db
}

export interface Seed {
  clinics: Record<string, unknown>[]
  doctors: Record<string, unknown>[]
  staff: Record<string, unknown>[]
  patients: Record<string, unknown>[]
  appointments: Record<string, unknown>[]
}

/** 빈 DB에 테이블을 만들고 자료를 넣는다. path를 주지 않으면 메모리에만 만든다(테스트용). */
export function createDb(seed: Seed, path = ':memory:'): Db {
  const db = new DatabaseSync(path)
  db.exec(SCHEMA)
  const insert = (table: string, rows: Record<string, unknown>[]) => {
    if (rows.length === 0) return
    const cols = Object.keys(rows[0])
    const stmt = db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`)
    for (const row of rows) stmt.run(...cols.map((c) => row[c] as string))
  }
  db.exec('BEGIN')
  insert('clinics', seed.clinics)
  insert('doctors', seed.doctors)
  insert('staff', seed.staff)
  insert('patients', seed.patients)
  insert('appointments', seed.appointments)
  db.exec('COMMIT')
  return db
}

function readSeed(): Seed {
  const read = (name: string) => JSON.parse(readFileSync(join(SEED_DIR, `${name}.json`), 'utf8'))
  return {
    clinics: read('clinics'),
    doctors: read('doctors'),
    staff: read('staff'),
    patients: read('patients'),
    appointments: read('appointments'),
  }
}

/** DB 파일을 지우고 data/seed의 자료로 다시 만든다. */
export function resetDb(): Db {
  mkdirSync(dirname(DB_PATH), { recursive: true })
  rmSync(DB_PATH, { force: true })
  return createDb(readSeed(), DB_PATH)
}

/** 서버가 쓰는 DB. 파일이 없으면 처음 상태로 만든다. */
export function openDb(): Db {
  return existsSync(DB_PATH) ? migrate(new DatabaseSync(DB_PATH)) : resetDb()
}
