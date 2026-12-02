import type { PipeTransform } from '@nestjs/common'
import type { ZodType } from 'zod'

/** 요청 본문을 계약(contracts)의 형식으로 검사한다. 맞지 않으면 ZodError가 나가고 400으로 응답한다. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    return this.schema.parse(value)
  }
}
