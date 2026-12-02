# 클리닉보드

병·의원이 예약을 관리할 때 쓰는 서비스입니다. 여러 의원이 한 서비스를 함께 쓰고, 의원마다 직원 계정과 환자용 주소가 따로 있습니다. 실습용으로 만든 가상 서비스이고, 의원·환자·예약은 모두 지어낸 것입니다. 전화번호는 실제로 쓰이지 않는 `010-0`으로 시작합니다.

## 실행

Node.js 22.13 이상이 필요합니다.

```bash
npm install
npm run dev
```

| 화면 | 주소 | 들어가는 방법 |
|---|---|---|
| 직원 화면 | http://localhost:5174/staff | `desk@malgeunsup.example` / `clinic1234` |
| 환자 화면 | http://localhost:5174/c/malgeunsup | 이름 `정유나`, 생년월일 `900514`, 전화 뒤 4자리 `7731` |
| API | http://localhost:4000/api | |

데이터를 처음 상태로 되돌리려면 서버를 끄고 `npm run db:reset`을 실행합니다.

## 서비스의 오늘은 2027년 3월 8일 월요일입니다

데이터가 이 날짜에 맞춰져 있어서, 서버를 언제 켜든 서비스의 시각은 2027년 3월 8일 오전 9시에서 시작합니다. 서버를 켠 뒤 흐른 시간만큼만 앞으로 갑니다.

## 무엇을 할 수 있나

| 누가 | 무엇을 |
|---|---|
| 의원 직원 | 하루 예약 현황 보기, 예약 상세와 변경 이력 보기, 예약을 다른 시간이나 다른 의사로 옮기기, 환자 찾기 |
| 환자 | 본인 확인 뒤 자기 예약 보기, 예약 시간 옮기기 |

## 지금 지키는 규칙

1. 직원은 자기 의원의 환자와 예약만 본다. 환자는 자기 예약만 본다.
2. 화면에 나가는 전화번호는 가운데 자리를 가린다.
3. 예약됨 상태의 예약만 옮길 수 있다.
4. 진료 시간 안의 30분 단위 시간으로만 옮긴다. 토요일, 일요일, 점심시간은 안 된다.
5. 지난 시간과 60일보다 먼 날짜로는 옮길 수 없다.
6. 같은 의사의 같은 시간에는 예약이 하나만 있다.
7. 예약을 옮기면 변경 이력을 남긴다.

## 구조

```
contracts/                요청·응답 형식 (프론트엔드와 백엔드가 함께 쓴다. 고치면 npm run dev가 다시 빌드한다)
backend/                  Node.js, TypeScript, NestJS 11, SQLite
  src/main.ts             서버 시작
  src/app.module.ts       모듈을 모으는 곳
  src/staff/              직원용 API (/api/staff) 컨트롤러
  src/patient/            환자용 API (/api/clinics, /api/patient) 컨트롤러
  src/appointments/       예약 조회와 변경 서비스
  src/auth/               로그인, 본인 확인, 가드
  src/rules/              예약 변경 규칙 (NestJS와 상관없는 순수 함수)
  src/masking.ts          전화번호·이름 가리기
  src/database/           DB 연결과 테이블 정의
  src/common/             시각, 오류 형식, 요청 검사
  tests/                  테스트
frontend/                 React, TypeScript, Vite
  src/pages/              화면
  src/copy/messages.ts    화면에 나오는 안내 문구
  src/api.ts              백엔드를 부르는 곳
data/seed/                처음 상태의 가상 데이터
docs/                     요구 문서, 보안 검토 점검표
```

## 자주 쓰는 명령

```bash
npm test                      # 백엔드와 프론트엔드 테스트
npm run coverage -w backend   # 커버리지
npm run typecheck -w backend  # 타입 검사
npm run build -w frontend     # 프론트엔드 빌드(타입 검사 포함)
```

## 글꼴

화면 글꼴은 [Pretendard](https://github.com/orioncactus/pretendard)(SIL Open Font License 1.1)입니다.
