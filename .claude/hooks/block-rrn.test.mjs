// 실행: node --test .claude/hooks/block-rrn.test.mjs
// 번호는 모두 지어낸 예시다.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { containsRrn, decide, BLOCK_REASON } from './block-rrn.mjs';

const SCRIPT = fileURLToPath(new URL('./block-rrn.mjs', import.meta.url));

/** 실제 훅처럼 stdin에 JSON을 넣어 스크립트를 실행한다. */
function runHook(prompt) {
  const input = JSON.stringify({
    session_id: 'test',
    hook_event_name: 'UserPromptSubmit',
    cwd: '/tmp',
    prompt,
  });
  const r = spawnSync(process.execPath, [SCRIPT], { input, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

const BLOCKED = [
  '900514-1234567',
  '9005141234567',
  '900514 1234567',
  '환자 정유나 900514-2234567 예약 옮겨 줘',
  '주민번호는9005142234567입니다',
  '외국인 등록번호 900514-5234567',
  '대시 변형 900514–1234567',
  '여러 줄\n둘째 줄 000101-3234567\n셋째 줄',
];

const ALLOWED = [
  '정유나 900514 본인 확인',
  '생년월일 900514, 전화 뒤 4자리 7731',
  '010-1234-5678로 연락',
  '주문번호 12345678901234567', // 더 긴 숫자열의 일부
  '991399-1234567', // 13월은 날짜가 아님
  '900514-9234567', // 뒤 첫 자리 9
  '900514  1234567', // 공백 두 칸
  '900514-123456', // 뒤 6자리뿐
  '예약 변경 사유 필수 기록 구현해 줘',
  '',
];

for (const prompt of BLOCKED) {
  test(`막는다: ${JSON.stringify(prompt)}`, () => {
    assert.equal(containsRrn(prompt), true);
    const { code, stdout } = runHook(prompt);
    assert.equal(code, 0);
    const out = JSON.parse(stdout);
    assert.equal(out.decision, 'block');
    assert.equal(out.reason, BLOCK_REASON);
  });
}

for (const prompt of ALLOWED) {
  test(`통과시킨다: ${JSON.stringify(prompt)}`, () => {
    assert.equal(containsRrn(prompt), false);
    const { code, stdout } = runHook(prompt);
    assert.equal(code, 0);
    assert.equal(stdout, '');
  });
}

test('안내 문구에 막힌 번호(또는 그 일부)를 다시 보여 주지 않는다', () => {
  const { stdout } = runHook('정유나 900514-2234567');
  assert.ok(!stdout.includes('900514'));
  assert.ok(!stdout.includes('2234567'));
  assert.match(stdout, /지우고 다시 보내/);
});

test('JSON이 아닌 입력이면 원문 전체를 검사한다', () => {
  assert.equal(decide('not json 900514-1234567')?.decision, 'block');
  assert.equal(decide('not json 900514'), null);
});
