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

## 팀 규칙

1. **업무 규칙은 `backend/src/rules/`에 순수 함수로 둔다.** 컨트롤러와 화면에는 규칙을 두지 않는다. 화면의 검사는 편의일 뿐이고 최종 판단은 백엔드가 한다. 서비스는 DB에서 값을 모아 규칙 함수(예: `checkReschedule`)에 넘기기만 한다.
   - 이유: NestJS·DB 없이 단위 테스트할 수 있고, 화면 검사는 요청을 직접 보내면 우회되기 때문이다.
2. **요청·응답 형식을 바꿀 때는 `contracts/src/index.ts`를 먼저 고친다.** zod 스키마가 단일 출처이고, 오류 `code` 값도 계약의 일부다.
   - 이유: 백엔드(`ZodPipe`)와 프론트엔드가 같은 스키마를 읽으므로, 한쪽만 고치면 두 쪽이 어긋난다.
3. **화면 문구는 `frontend/src/copy/messages.ts`에만 둔다.** 오류 문구는 `errorMessage(code, ...)`로 오류 코드에서 찾는다. 서버 호출은 `src/api.ts`만 거친다.
   - 이유: 문구 검토·수정을 한 파일에서 끝내고, 서버 메시지 문구가 바뀌어도 화면이 흔들리지 않게 하기 위해서다.
4. **기능을 바꿀 때는 실패하는 테스트를 먼저 쓴다.** 끝내기 전에 `npm test`와 타입 검사(`npm run typecheck -w backend`, `npm run build -w frontend`)를 돌려 통과를 확인한다.
   - 이유: 테스트가 실제로 그 변경을 잡는지 확인하고, 테스트만 통과하고 타입이 깨진 채 끝나는 일을 막기 위해서다.
5. **`data/seed/`와 `backend/var/*.db`는 읽거나 출력·인용하지 않는다.** 데이터 모양은 `data/sample_masked.json`으로 본다. 서브에이전트나 외부 서비스에 넘기는 내용에도 환자 정보를 넣지 않는다.
   - 이유: 환자 원본 데이터(git 제외)라 대화·로그에 남으면 유출이기 때문이다.
6. **모든 조회는 의원(`clinicId`)으로 좁힌다. 화면에 나가는 전화번호는 `masking.ts`의 `maskPhone`을 거친다.** 자세한 내용은 아래 '의원 간 격리'·'마스킹'.
   - 이유: 여러 의원이 한 DB를 쓰므로 조건 하나만 빠져도 다른 의원 환자 정보가 보이기 때문이다.
7. **요구 문서(`docs/요구_*.md`)에서 정하지 않은 것은 임의로 정하지 말고 먼저 묻는다.**
   - 이유: 추측으로 만든 동작은 나중에 되돌리는 비용이 크고, 의료 현장 규칙은 코드로 추측할 수 없기 때문이다.
8. **보고와 커밋 메시지는 한국어로 쓴다.**
   - 이유: 팀의 작업 언어이고, 요구 문서·화면 문구·이력과 같은 말로 맞추기 위해서다.

## 환자 데이터 그 밖의 주의

- 테스트 픽스처(`backend/tests/helpers.ts`)는 지어낸 이름과 `010-0`으로 시작하는 쓰이지 않는 번호만 쓴다.
- 보안 검토 기준은 `docs/보안검토_점검표.md`. 환자 정보 경로를 바꾸는 변경은 사람 승인을 따로 받는다.

## 아키텍처

**의원 간 격리** — 세션(`auth/session.service.ts`)의 `clinicId`를 컨트롤러가 `AppointmentsService`에 넘기고, 서비스의 모든 쿼리는 `clinic_id = ?`로 좁힌다. 환자 API는 `patientId`가 본인인지도 확인하고, 아니면 403이 아닌 404(`notFound`)를 낸다. 새 쿼리에서 두 조건을 빠뜨리지 않는다.

**API 세 갈래**
- `/api/staff/*` — `StaffGuard`. 의사 변경 포함 예약 이동 가능.
- `/api/clinics/:slug` — 로그인 없음. `verify`가 이름+생년월일 6자리+전화 뒤 4자리로 환자 세션을 만든다.
- `/api/patient/*` — `PatientGuard`. 날짜·시간만 옮길 수 있고 `doctorId`는 컨트롤러에서 버린다.
- 세션은 서버 메모리 `Map`이라 서버를 재시작하면 로그아웃된다.

**예약 변경** — 규칙 통과 후 트랜잭션 안에서 `appointments` 갱신 + `appointment_changes` 이력 삽입. 같은 의사·같은 시간 중복은 DB 부분 유니크 인덱스(`one_per_slot`)로도 막는다.

**오류** — `AppError(status, code, message)`를 던지면 전역 `ErrorFilter`가 `{ error: { code, message } }`로 바꾼다(ZodError → 400 `BAD_REQUEST`).

**시각** — "지금"은 항상 `common/clock.ts`의 `now()`(기본 2027-03-08 월 09:00 시작, `CLINICBOARD_NOW`로 변경). `new Date()`를 직접 쓰지 않고, 규칙 함수와 서비스는 `now`를 인자로 받는다.

**DB** — 스키마는 `database/db.ts`, 마이그레이션 도구 없음 → 스키마를 바꾸면 `npm run db:reset`. 상태·행위자 값은 한국어 문자열(`'예약됨'`, `'직원'`, `'환자'` 등).

**마스킹** — 새 응답에 환자 필드를 넣을 때도 `maskPhone`을 거치고, 화면에서 쓰지 않는 환자 필드는 내보내지 않는다.

**테스트** — 백엔드 vitest는 SWC로 변환(데코레이터 메타데이터). `tests/helpers.ts`의 `testApp()`이 메모리 DB 앱을 만들고, 고정 시각은 `NOW`(2027-03-08 09:00).

## 진행 중인 요구

`docs/요구_예약변경.md`: 예약 변경 사유 필수 기록, 진료 당일 환자 변경 금지(직원은 허용), 막혔을 때 안내 문구. 사유 형식·길이·기존 이력 표시는 아직 정해지지 않았으므로 구현 전에 확인한다(규칙 7).
