import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { WholesaleAccessService } from '../../wholesale-access/wholesale-access.service';
import { readWholesaleAccessToken } from '../../wholesale-access/wholesale-token';

@Injectable()
export class WholesaleAccessGuard implements CanActivate {
  constructor(private wholesaleAccessService: WholesaleAccessService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const token = readWholesaleAccessToken(req);
    const session =
      await this.wholesaleAccessService.requireAccessFromToken(token);
    (req as Request & { wholesaleSession?: typeof session }).wholesaleSession =
      session;
    return true;
  }
}

export function getWholesaleSession(req: Request) {
  return (req as Request & { wholesaleSession?: { id: string } })
    .wholesaleSession;
}
