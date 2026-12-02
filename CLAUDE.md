# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

클리닉보드: 여러 병·의원이 함께 쓰는 예약 관리 서비스(실습용 가상 서비스). npm workspaces 모노레포 — `contracts`, `backend`(NestJS 11 + `node:sqlite`), `frontend`(React 19 + Vite). Node.js 22.13 이상 필요(`node:sqlite` 때문).

## 명령

```bash
npm install                     # prepare 단계에서 contracts를 빌드한다
npm run dev                     # contracts watch + API(4000) + 웹(5174, /api는 4000으로 프록시)
npm test                        # contracts 빌드 → 백엔드 → 프론트엔드 테스트
npm run db:reset                # 서버를 끈 뒤 실행. backend/var/clinicboard.db를 data/seed로 다시 만든다

npm test -w backend -- tests/reschedule.test.ts        # 파일 하나만
npm test -w backend -- -t "테스트 이름 일부"            # 이름으로 하나만
npm run typecheck -w backend
npm run coverage -w backend     # 범위: src/rules, src/masking.ts, src/appointments
npm run build -w frontend       # tsc -b 타입 검사 포함
```

`contracts`를 고친 뒤 `npm run dev` 밖에서 백엔드/프론트를 돌릴 때는 `npm run build -w contracts`를 먼저 해야 한다(두 패키지 모두 `contracts/dist`를 읽는다).

실습 계정: 직원 `desk@malgeunsup.example` / `clinic1234` (http://localhost:5174/staff), 환자 http://localhost:5174/c/malgeunsup — 이름 `정유나`, 생년월일 `900514`, 전화 뒤 4자리 `7731`.

## 환자 데이터 취급 (중요)

- `data/seed/`는 환자 원본 데이터이고 git에 넣지 않는다(.gitignore). 이 폴더와 `backend/var/*.db`를 읽거나 내용을 출력·인용하지 않는다. 자료의 모양이 필요하면 가려 둔 표본 `data/sample_masked.json`을 본다.
- 서브에이전트나 외부 서비스에 넘기는 내용에 환자 정보를 넣지 않는다.
- 테스트 픽스처(`backend/tests/helpers.ts`)는 지어낸 이름과 `010-0`으로 시작하는 쓰이지 않는 번호만 쓴다.
- 보안 검토 기준은 `docs/보안검토_점검표.md`(접근 권한, 의원 간 격리, 마스킹, 접속기록 등). 환자 정보 경로를 바꾸는 변경은 사람 승인을 따로 받는다.

## 아키텍처

**계약(contracts/src/index.ts)** — zod 스키마가 요청·응답의 단일 출처다. 백엔드는 `new ZodPipe(Schema)`로 요청 본문을 검사하고, 프론트엔드는 같은 이름의 타입으로 응답을 읽는다. 새 필드는 여기서부터 추가한다.

**의원 간 격리** — 멀티테넌트. 세션(`auth/session.service.ts`)에 `clinicId`가 들어 있고, 컨트롤러는 항상 세션의 `clinicId`를 `AppointmentsService`에 넘긴다. 서비스의 모든 쿼리는 `clinic_id = ?`로 범위를 좁힌다. 환자 API는 여기에 더해 `patientId`가 본인인지 확인하고, 아니면 403이 아닌 404(`notFound`)를 낸다. 새 쿼리를 쓸 때 이 두 조건을 빠뜨리지 않는다.

**API 세 갈래**
- `/api/staff/*` (`staff/staff.controller.ts`) — `StaffGuard`. 의사 변경 포함 예약 이동 가능.
- `/api/clinics/:slug` (`patient/clinics.controller.ts`) — 로그인 없음. `verify`가 이름+생년월일 6자리+전화 뒤 4자리로 환자 세션을 만든다.
- `/api/patient/*` (`patient/patient.controller.ts`) — `PatientGuard`. 날짜·시간만 옮길 수 있고 `doctorId`는 컨트롤러에서 버린다.
- 가드는 `req.session`에 세션을 넣고, 핸들러는 `@CurrentSession()`으로 받는다. 세션은 서버 메모리 `Map`(쿠키 `cb_staff`/`cb_patient`)이라 서버를 재시작하면 로그아웃된다.

**예약 변경 흐름** — `AppointmentsService.reschedule`가 DB에서 값을 모아 `rules/reschedule.ts`의 `checkReschedule`(NestJS·DB와 무관한 순수 함수)에 넘기고, 통과하면 트랜잭션 안에서 `appointments` 갱신 + `appointment_changes` 이력 삽입을 한다. 업무 규칙은 `checkReschedule`에 추가하고 `tests/reschedule.test.ts`에서 단위 테스트한다. 같은 의사·같은 시간 중복은 DB의 부분 유니크 인덱스(`one_per_slot`, `status = '예약됨'`)로도 막는다.

**오류 형식** — 업무·권한 오류는 `AppError(status, code, message)`를 던진다. 전역 `ErrorFilter`가 모든 오류를 `{ error: { code, message } }`로 바꾼다(ZodError → 400 `BAD_REQUEST`). 프론트엔드 `api.ts`의 `ApiError.code`로 분기하므로 `code` 값은 계약의 일부로 취급한다.

**시각** — 서비스의 "지금"은 항상 `common/clock.ts`의 `now()`를 쓴다(2027-03-08 월 09:00에서 시작해 부팅 후 경과 시간만큼 흐름, `CLINICBOARD_NOW`로 시작점 변경 가능). `new Date()`를 직접 쓰지 않는다. 규칙 함수와 서비스는 `now`를 인자로 받는다.

**DB** — `database/db.ts`에 스키마가 있고 마이그레이션 도구는 없다. 스키마를 바꾸면 `npm run db:reset`이 필요하다. 컬럼은 snake_case, 계약은 camelCase라 서비스에서 변환한다. 상태·행위자 값은 한국어 문자열(`'예약됨'`, `'직원'`, `'환자'` 등).

**마스킹** — 화면으로 나가는 전화번호는 `masking.ts`의 `maskPhone`을 거친다(서비스의 `view()`, `searchPatients`). 새 응답에 환자 필드를 넣을 때도 마찬가지이고, 화면에서 쓰지 않는 환자 필드는 내보내지 않는다.

## 테스트

- 백엔드 vitest는 SWC로 변환한다(NestJS 데코레이터 메타데이터 때문). `tests/helpers.ts`의 `testApp()`이 메모리 DB(`createDb(seed)`)를 `DB` 프로바이더에 끼운 앱을 만들고, supertest로 부른다. 고정 시각은 `NOW`(2027-03-08 09:00).
- 프론트엔드 테스트는 `src/**/*.test.ts`(현재 `copy/messages.test.ts`).

## 프론트엔드 규칙

- 서버 호출은 `src/api.ts`만 거친다.
- 화면 문구는 `src/copy/messages.ts`에 모은다. 문구를 고칠 때는 이 파일만 고친다.
- 라우트: `/staff/*`(직원), `/c/:slug/*`(환자) — `src/main.tsx`.

## 진행 중인 요구

`docs/요구_예약변경.md`: 예약 변경 사유 필수 기록, 진료 당일 환자 변경 금지(직원은 허용), 막혔을 때 안내 문구. 사유 형식·길이·기존 이력 표시는 아직 정해지지 않았으므로 구현 전에 확인한다.
