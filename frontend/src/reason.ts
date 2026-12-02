// 화면에서 고른 변경 사유를 계약(RescheduleReason) 모양으로 만든다.
// 여기서 하는 검사는 버튼을 눌러도 되는지 알려 주는 편의일 뿐이고, 최종 판단은 백엔드가 한다.
import { REASON_TEXT_MAX, ReasonCategory, RescheduleReason } from '@clinicboard/contracts'
import { messages } from './copy/messages.ts'

/** 고른 사유와 직접 쓴 글. 아직 고르지 않았으면 category는 ''. */
export type ReasonDraft = { category: string; text: string }

export const emptyReason: ReasonDraft = { category: '', text: '' }

/** 요청에 실을 사유. 계약에 맞지 않으면(고르지 않음, '기타'인데 비었음, 너무 김) null. */
export function toReason(draft: ReasonDraft): RescheduleReason | null {
  const category = ReasonCategory.safeParse(draft.category)
  if (!category.success) return null
  const reason: RescheduleReason =
    category.data === '기타' ? { category: category.data, text: draft.text.trim() } : { category: category.data }
  return RescheduleReason.safeParse(reason).success ? reason : null
}

/** '기타' 직접 입력 칸 아래에 보여 줄 문제. 문제가 없으면 ''. */
export function reasonTextProblem(draft: ReasonDraft): string {
  if (draft.category !== '기타') return ''
  if (draft.text.trim().length > REASON_TEXT_MAX) return messages.reason.textTooLong(REASON_TEXT_MAX)
  return ''
}
