// 시스템 시각. 데이터가 2027년 3월 8일 월요일에 맞춰져 있어서,
// 서버를 언제 켜든 그날 오전 9시에서 시작해 켠 뒤 흐른 시간만큼만 앞으로 간다.
const START = new Date(process.env.CLINICBOARD_NOW ?? '2027-03-08T09:00:00')
const bootedAt = Date.now()

export function now(): Date {
  return new Date(START.getTime() + (Date.now() - bootedAt))
}

const two = (n: number) => String(n).padStart(2, '0')

/** YYYY-MM-DD */
export function dateOf(d: Date): string {
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

/** YYYY-MM-DD HH:MM:SS */
export function stamp(d: Date): string {
  return `${dateOf(d)} ${two(d.getHours())}:${two(d.getMinutes())}:${two(d.getSeconds())}`
}
