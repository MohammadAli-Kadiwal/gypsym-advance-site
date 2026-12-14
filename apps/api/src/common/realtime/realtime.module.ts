import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { RealtimeService } from './realtime.service';
import { RealtimeController } from './realtime.controller';
import { RealtimeBroadcastInterceptor } from './realtime.interceptor';

@Global()
@Module({
  controllers: [RealtimeController],
  providers: [
    RealtimeService,
    {
      provide: APP_INTERCEPTOR,
      useClass: RealtimeBroadcastInterceptor,
    },
  ],
  exports: [RealtimeService],
})
export class RealtimeModule {}
