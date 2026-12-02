// 로그인했는지 확인하는 가드와, 컨트롤러에서 로그인 정보를 꺼내는 데코레이터.
import { createParamDecorator, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common'
import { SessionService } from './session.service'

/** 직원으로 로그인해야 지나간다. 아니면 401. */
@Injectable()
export class StaffGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest()
    req.session = this.sessions.requireStaff(req)
    return true
  }
}

/** 본인 확인을 거친 환자여야 지나간다. 아니면 401. */
@Injectable()
export class PatientGuard implements CanActivate {
  constructor(private readonly sessions: SessionService) {}

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest()
    req.session = this.sessions.requirePatient(req)
    return true
  }
}

/** 가드가 확인해 둔 로그인 정보. StaffGuard 뒤에서는 StaffSession, PatientGuard 뒤에서는 PatientSession이다. */
export const CurrentSession = createParamDecorator(
  (_data: unknown, context: ExecutionContext) => context.switchToHttp().getRequest().session,
)
