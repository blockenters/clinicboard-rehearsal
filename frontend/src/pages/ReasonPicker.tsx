import { REASON_TEXT_MAX } from '@clinicboard/contracts'
import { messages } from '../copy/messages.ts'
import { reasonTextProblem, type ReasonDraft } from '../reason.ts'

/** 변경 사유를 목록에서 고른다. '기타'를 고르면 직접 쓰는 칸이 나온다. */
export default function ReasonPicker({
  options,
  value,
  onChange,
}: {
  options: readonly string[]
  value: ReasonDraft
  onChange: (next: ReasonDraft) => void
}) {
  const problem = reasonTextProblem(value)
  return (
    <>
      <label>{messages.reason.label}
        <select value={value.category} onChange={(e) => onChange({ category: e.target.value, text: value.text })}>
          <option value="" disabled>{messages.reason.placeholder}</option>
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      </label>
      {value.category === '기타' && (
        <label>{messages.reason.textLabel}
          <input
            type="text"
            value={value.text}
            placeholder={messages.reason.textPlaceholder}
            aria-invalid={problem ? true : undefined}
            onChange={(e) => onChange({ category: value.category, text: e.target.value })}
          />
          <span className="hint">{messages.reason.count(value.text.trim().length, REASON_TEXT_MAX)}</span>
          {problem && <span className="hint" role="alert"> {problem}</span>}
          {!problem && value.text.trim().length === 0 && <span className="hint"> {messages.reason.textRequired}</span>}
        </label>
      )}
    </>
  )
}
