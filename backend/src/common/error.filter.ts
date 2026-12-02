import type { ErrorResponse } from '@clinicboard/contracts'
import { Catch, HttpException, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common'
import type { Response } from 'express'
import { ZodError } from 'zod'
import { AppError } from './errors'

/** 모든 오류를 같은 형식으로 내보낸다: { error: { code, message } } */
@Catch()
export class ErrorFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    let status = 500
    let body: ErrorResponse = { error: { code: 'INTERNAL', message: '요청을 처리하지 못했습니다.' } }
    if (err instanceof AppError) {
      status = err.status
      body = { error: { code: err.code, message: err.message } }
    } else if (err instanceof ZodError) {
      status = 400
      body = { error: { code: 'BAD_REQUEST', message: err.issues[0]?.message ?? '요청 형식이 올바르지 않습니다.' } }
    } else if (err instanceof HttpException) {
      // 없는 주소처럼 NestJS가 직접 던진 오류
      status = err.getStatus()
      body = { error: { code: status === 404 ? 'NOT_FOUND' : 'BAD_REQUEST', message: err.message } }
    } else {
      console.error(err)
    }
    host.switchToHttp().getResponse<Response>().status(status).json(body)
  }
}
