// 화면에서 고른 사유가 요청에 실릴 모양(계약)으로 바뀌는지 확인.
import { RescheduleRequest } from '@clinicboard/contracts'
import { describe, expect, it } from 'vitest'
import { reasonTextProblem, toReason } from './reason.ts'

describe('화면의 변경 사유 → 요청 사유', () => {
  it('고르지 않으면 보낼 수 없다', () => {
    expect(toReason({ category: '', text: '' })).toBeNull()
  })

  it('목록의 사유는 category만 싣고, 남아 있던 글은 버린다', () => {
    expect(toReason({ category: '개인 일정', text: '이전에 쓴 글' })).toEqual({ category: '개인 일정' })
  })

  it("'기타'는 앞뒤 공백을 뺀 글을 싣는다", () => {
    expect(toReason({ category: '기타', text: '  출장  ' })).toEqual({ category: '기타', text: '출장' })
  })

  it("'기타'에 공백만 쓰면 보낼 수 없다", () => {
    expect(toReason({ category: '기타', text: '   ' })).toBeNull()
  })

  it("'기타'는 100자까지 보내고, 101자는 막고 안내한다", () => {
    expect(toReason({ category: '기타', text: '나'.repeat(100) })).not.toBeNull()
    expect(reasonTextProblem({ category: '기타', text: '나'.repeat(100) })).toBe('')
    expect(toReason({ category: '기타', text: '나'.repeat(101) })).toBeNull()
    expect(reasonTextProblem({ category: '기타', text: '나'.repeat(101) })).toContain('100자')
  })

  it('만든 사유로 꾸린 요청은 계약에 맞는다', () => {
    const reason = toReason({ category: '증상 변화', text: '' })
    expect(RescheduleRequest.safeParse({ date: '2027-03-11', time: '15:00', reason }).success).toBe(true)
  })
})
