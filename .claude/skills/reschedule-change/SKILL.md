---
name: reschedule-change
description: 예약 변경 규칙이나 예약 변경 화면(환자·직원)을 고칠 때 쓰는 절차. "예약 변경", "예약 이동", "당일 변경", "변경 사유", "변경 이력", "reschedule", "checkReschedule" 같은 말이 나오는 요청이나 docs/요구_*.md 중 예약 변경을 다루는 문서를 구현할 때 쓴다.
---

# 예약 변경 작업 절차

## 1. 실패 시나리오부터 적는다

요구 문서를 읽고, 코드를 고치기 전에 시나리오 목록을 먼저 적는다.

- **막혀야 하는 경우**와 **허용돼야 하는 경우**를 짝으로 적는다. 막는 조건마다 바로 옆의 허용 경우(경곗값, 다른 행위자)를 하나 이상 둔다.
- 행위자를 나눠 본다: 환자(`/api/patient/*`)와 직원(`/api/staff/*`)은 경로·가드·허용 범위가 다르다.
- 막혔을 때 오류 `code`, HTTP 상태, 화면 안내를 시나리오마다 적는다.
- 막혔을 때 예약과 `appointment_changes` 이력이 둘 다 그대로인지도 시나리오에 넣는다.

**멈추고 묻는 것(업무 정책):** 누가 무엇을 할 수 있는지, 입력 형식·길이·필수 여부, 화면에 무엇을 보여 줄지, 기존 데이터를 어떻게 다룰지처럼 의원이 정할 일. 요구 문서에 없으면 목록에 "미정"으로 표시하고 질문한 뒤 기다린다.

**스스로 정하는 것(구현 세부):** 검사 순서와 여러 오류가 겹칠 때 무엇을 먼저 알리는지, 오류 코드 이름, 함수·파일 구성. 정한 내용은 보고에 적는다.

## 2. 고치는 순서

1. `contracts/src/index.ts` — 요청 스키마, 오류 `code`. 고친 뒤 `npm run build -w contracts`.
2. `backend/tests/reschedule.test.ts` — 규칙 단위 테스트를 시나리오마다 쓴다. 돌려서 **실패하는 것을 확인**한다(실패 이유가 기대한 것인지도 본다).
3. `backend/src/rules/` — 규칙 함수를 고쳐 2의 테스트를 통과시킨다. 새 입력(행위자, 사유 등)은 `RescheduleInput`에 인자로 넣는다.
4. `backend/src/appointments/appointments.service.ts` — 규칙에 넘길 값을 모으고, 이력 저장을 같은 트랜잭션 안에서 바꾼다. DB 스키마를 바꾸면 `database/db.ts`도.
5. `staff/`·`patient/` 컨트롤러 — 계약 스키마 연결과 행위자 전달만. 경로별 API 동작은 `backend/tests/api.test.ts`에 테스트를 먼저 추가해 실패를 확인한다.
6. `frontend/src/copy/messages.ts` — 새 오류 코드의 문구. `messages.test.ts`에 코드별 문구 테스트를 추가한다.
7. 화면 — `pages/PatientChange.tsx`, `pages/StaffAppointment.tsx`(필요하면 `SlotPicker.tsx`). 화면 검사는 편의용이라 서버 오류 `code`를 받았을 때의 표시도 반드시 처리한다.

## 3. 끝내기 전 확인

```bash
npm test
npm run typecheck -w backend
npm run build -w frontend
```

셋 다 통과해야 끝난다. 실패하면 출력과 함께 보고한다.

## 4. 보고 (한국어)

- **바꾼 동작:** 행위자별로 전/후를 적는다. 스스로 정한 구현 세부(검사 순서 등)도 여기에.
- **시나리오별 테스트:** 1의 목록 각 항목 → 테스트 파일과 테스트 이름. 테스트가 없는 항목은 이유를 적는다.
- **확인하지 못한 것:** 실제 화면에서 눌러 보지 않은 것, 미정으로 남긴 정책, 테스트로 못 잡은 경우.
