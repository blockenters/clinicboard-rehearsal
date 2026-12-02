/** 전화번호의 가운데 자리를 가린다. 010-1234-5678 → 010-****-5678 */
export function maskPhone(phone: string): string {
  const parts = phone.split('-')
  if (parts.length !== 3) return '***'
  return `${parts[0]}-${'*'.repeat(parts[1].length)}-${parts[2]}`
}

/** 이름의 가운데 글자를 가린다. 홍길동 → 홍*동, 이산 → 이* */
export function maskName(name: string): string {
  if (name.length <= 1) return '*'
  if (name.length === 2) return name[0] + '*'
  return name[0] + '*'.repeat(name.length - 2) + name[name.length - 1]
}
