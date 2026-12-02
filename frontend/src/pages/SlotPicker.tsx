/** 빈 시간 가운데 하나를 고른다. */
export default function SlotPicker({ slots, value, onPick }: { slots: string[]; value: string; onPick: (time: string) => void }) {
  return (
    <div className="slots" role="radiogroup" aria-label="시간 고르기">
      {slots.map((t) => (
        <button key={t} type="button" role="radio" aria-checked={t === value} className={'slot' + (t === value ? ' on' : '')} onClick={() => onPick(t)}>
          {t}
        </button>
      ))}
    </div>
  )
}
