import { describe, expect, it } from 'vitest'
import { errorMessage } from './messages.ts'

describe('오류 안내 문구', () => {
  it('아는 코드는 정해 둔 문구로 바꾼다', () => {
    expect(errorMessage('SLOT_TAKEN', '서버 문장')).toContain('다른 시간')
  })

  it('모르는 코드는 서버가 준 문장을 쓴다', () => {
    expect(errorMessage('SOMETHING', '서버 문장')).toBe('서버 문장')
  })
})
