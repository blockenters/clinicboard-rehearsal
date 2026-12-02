/** 업무 규칙이나 권한에 걸렸을 때 던진다. code는 프론트엔드가 구분하는 값이다. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

export const unauthorized = () => new AppError(401, 'UNAUTHORIZED', '로그인이 필요합니다.')
export const notFound = (what: string) => new AppError(404, 'NOT_FOUND', `${what}을(를) 찾을 수 없습니다.`)
