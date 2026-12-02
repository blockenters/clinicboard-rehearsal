const WEEKDAYS = '일월화수목금토'

function parts(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return { y, m, d, weekday: WEEKDAYS[new Date(y, m - 1, d).getDay()] }
}

/** 3월 9일 (화) */
export function kdate(iso: string): string {
  const { m, d, weekday } = parts(iso)
  return `${m}월 ${d}일 (${weekday})`
}

/** 2027년 3월 9일 화요일 */
export function kdateLong(iso: string): string {
  const { y, m, d, weekday } = parts(iso)
  return `${y}년 ${m}월 ${d}일 ${weekday}요일`
}

/** 날짜를 며칠 옮긴다. 주말은 건너뛴다. */
export function shiftWeekday(iso: string, step: number): string {
  const { y, m, d } = parts(iso)
  const date = new Date(y, m - 1, d)
  do date.setDate(date.getDate() + step)
  while (date.getDay() === 0 || date.getDay() === 6)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

export const STATUS_CLASS: Record<string, string> = { 예약됨: 'live', 진료완료: 'done', 취소: 'cancel', 미방문: 'noshow' }
