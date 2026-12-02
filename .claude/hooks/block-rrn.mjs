#!/usr/bin/env node
// UserPromptSubmit 훅: 프롬프트에 주민등록번호가 있으면 Claude에게 넘기지 않고 막는다.
//
// 잡는 형식: 900514-1234567, 9005141234567, 900514 1234567
// 통과: 생년월일 6자리만 있는 문장(예: "정유나 900514 본인 확인")
//
// 판단 기준
// - 앞 6자리: YYMMDD (월 01~12, 일 01~31)
// - 구분자: 없음, 하이픈(-, ‐, –, —), 공백 한 칸
// - 뒤 7자리: 첫 자리 1~8(내국인 1~4, 외국인 5~8)
// - 앞뒤에 다른 숫자가 붙어 있으면(더 긴 숫자열의 일부) 잡지 않는다.
// - 2020년 10월 이후 번호는 검증 숫자 규칙이 없어 체크섬은 보지 않는다.
//
// 막을 때는 {"decision":"block","reason":...}를 출력한다. 프롬프트는 지워지고
// reason만 사용자에게 보인다. reason에는 잡힌 번호를 넣지 않는다.

import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const RRN_PATTERN =
  /(?<!\d)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])(?:[-‐–—]| )?[1-8]\d{6}(?!\d)/u;

export function containsRrn(text) {
  return typeof text === 'string' && RRN_PATTERN.test(text);
}

export const BLOCK_REASON = [
  '프롬프트에 주민등록번호로 보이는 13자리 번호가 있어 Claude에게 보내지 않았습니다.',
  '환자 개인정보가 대화·로그에 남지 않도록 막는 규칙입니다(CLAUDE.md 팀 규칙 5).',
  '번호를 지우고 다시 보내 주세요. 본인 확인이 필요하면 생년월일 6자리만 쓰면 됩니다.',
].join('\n');

/** 훅 입력(JSON 문자열)을 받아 막을지 판단한다. 막으면 출력할 객체, 아니면 null. */
export function decide(rawInput) {
  let prompt;
  try {
    prompt = JSON.parse(rawInput).prompt;
  } catch {
    // 입력을 해석하지 못하면 원문 전체를 검사한다(놓치는 쪽보다 막는 쪽이 안전).
    prompt = rawInput;
  }
  if (typeof prompt !== 'string') prompt = String(rawInput);
  return containsRrn(prompt) ? { decision: 'block', reason: BLOCK_REASON } : null;
}

async function main() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const result = decide(Buffer.concat(chunks).toString('utf8'));
  if (result) process.stdout.write(JSON.stringify(result));
  process.exit(0);
}

// 심볼릭 링크(/tmp → /private/tmp)나 공백·한글 경로에서도 직접 실행을 알아보도록
// 실경로끼리 비교한다. 단순 문자열 비교는 이런 경로에서 main()을 건너뛰어 아무것도 막지 못한다.
const isDirectRun =
  process.argv[1] &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
if (isDirectRun) main();
