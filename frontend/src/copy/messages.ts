// 화면에 나오는 안내 문구를 모아 둔 곳. 문구를 고칠 때는 이 파일만 고친다.
import type { RescheduleReason } from '@clinicboard/contracts'

export const messages = {
  landing: {
    lead: '의원의 예약을 한 화면에서 관리합니다.',
    staff: '의원 직원은 예약 현황을 보고 환자의 예약을 옮깁니다.',
    patient: '환자는 의원이 알려 준 주소에서 자기 예약을 확인하고 시간을 바꿉니다.',
    demo: '실습용으로 만든 가상 서비스입니다. 의원, 환자, 예약은 모두 지어낸 것입니다.',
  },
  staff: {
    loginHint: '실습용 계정: desk@malgeunsup.example / clinic1234',
    noAppointments: '이 날은 예약이 없습니다.',
    pickSlot: '의사와 날짜를 고르면 빈 시간이 나옵니다.',
    noSlots: '이 날은 빈 시간이 없습니다. 다른 날짜를 고르세요.',
    rescheduled: '예약을 옮겼습니다.',
    notActive: '이 예약은 옮길 수 없는 상태입니다.',
    searchHint: '이름, 환자번호, 전화번호 뒷자리로 찾습니다.',
    noPatients: '찾는 환자가 없습니다.',
  },
  patient: {
    verifyLead: '예약할 때 남긴 정보로 본인을 확인합니다.',
    verifyHint: '실습용 환자: 정유나 / 900514 / 7731',
    noAppointments: '예정된 예약이 없습니다.',
    pickDate: '옮길 날짜를 고르면 빈 시간이 나옵니다.',
    noSlots: '이 날은 빈 시간이 없습니다. 다른 날짜를 고르세요.',
    rescheduled: '예약 시간을 바꿨습니다.',
    callClinic: (phone: string) => `전화로 문의해 주세요. ${phone}`,
  },
  reason: {
    label: '변경 사유',
    placeholder: '사유를 고르세요',
    textLabel: '사유 직접 쓰기',
    textPlaceholder: '예약을 바꾸는 사유를 적어 주세요.',
    count: (len: number, max: number) => `${len} / ${max}자`,
    textRequired: "'기타'를 고르면 사유를 직접 써 주세요.",
    textTooLong: (max: number) => `사유는 ${max}자까지 쓸 수 있습니다.`,
    historyHeader: '사유',
    none: '기록 없음',
  },
} as const

/** 서버가 돌려준 오류 코드에 맞는 안내 문구. 없는 코드는 서버가 준 문장을 그대로 쓴다. */
const byCode: Record<string, string> = {
  UNAUTHORIZED: '다시 로그인해 주세요.',
  BAD_LOGIN: '이메일 또는 비밀번호가 맞지 않습니다.',
  NOT_VERIFIED: '입력한 정보와 맞는 예약을 찾지 못했습니다. 이름, 생년월일, 전화번호를 확인해 주세요.',
  SLOT_TAKEN: '방금 다른 예약이 들어온 시간입니다. 다른 시간을 골라 주세요.',
  PAST_TIME: '지난 시간으로는 옮길 수 없습니다.',
  SAME_DAY: '진료 당일에는 화면에서 예약을 바꿀 수 없습니다. 의원에 전화해 주시면 바꿔 드립니다.',
  REASON_NOT_ALLOWED: '고를 수 없는 변경 사유입니다. 목록에 있는 사유를 골라 주세요.',
}

export function errorMessage(code: string, serverMessage: string): string {
  return byCode[code] ?? (serverMessage || '요청을 처리하지 못했습니다. 잠시 뒤에 다시 해 주세요.')
}

/** 직원 화면 변경 이력에 보여 줄 사유. 사유 기능 이전의 이력(null)은 "기록 없음", '기타'는 직접 쓴 사유를 보여 준다. */
export function reasonLabel(reason: RescheduleReason | null): string {
  if (!reason) return messages.reason.none
  const text = reason.text?.trim()
  if (reason.category === '기타') return text ? `기타: ${text}` : '기타'
  return reason.category
}
