import { Controller, Query, Res, Sse, UnauthorizedException } from '@nestjs/common';
import { Observable, interval, merge } from 'rxjs';
import { map } from 'rxjs/operators';
import type { Response } from 'express';
import { RealtimeService } from './realtime.service';
import { AuthService } from '../../modules/auth/auth.service';

@Controller('events')
export class RealtimeController {
  constructor(
    private readonly realtimeService: RealtimeService,
    private readonly authService: AuthService,
  ) {}

  @Sse('stream')
  async stream(
    @Query('token') token: string | undefined,
    @Query('entities') entitiesParam: string | undefined,
    @Res({ passthrough: true }) res: Response,
  ): Promise<Observable<MessageEvent>> {
    if (!token) {
      throw new UnauthorizedException('Authentication token required for realtime stream');
    }

    try {
      await this.authService.validateSession(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired realtime stream token');
    }

    // Disable proxy/nginx buffering for instant SSE delivery
    res.setHeader('X-Accel-Buffering', 'no');
    res.setHeader('Cache-Control', 'no-cache, no-transform');

    const entities = entitiesParam
      ? entitiesParam.split(',').map((s) => s.trim()).filter(Boolean)
      : undefined;

    const heartbeat$ = interval(25000).pipe(
      map(() => ({
        data: JSON.stringify({ type: 'ping', ts: Date.now() }),
        type: 'ping',
      }) as MessageEvent),
    );

    return merge(this.realtimeService.streamForEntities(entities), heartbeat$);
  }
}
