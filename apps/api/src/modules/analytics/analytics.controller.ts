import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AnalyticsService } from './analytics.service';
import { RecordWebVitalsBatchDto, WebVitalItemDto } from './dto/record-web-vital.dto';
import { AuthGuard } from '../../common/guards/auth.guard';

@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  /**
   * Public endpoint to receive anonymized Google Core Web Vitals & PWA telemetry.
   * Supports both `{ metrics: [...] }` batch payloads and single metric objects.
   */
  @Post('web-vitals')
  async recordWebVitals(@Body() body: RecordWebVitalsBatchDto | WebVitalItemDto) {
    const items = 'metrics' in body && Array.isArray(body.metrics)
      ? body.metrics
      : [body as WebVitalItemDto];
    return this.analyticsService.recordMetrics(items);
  }

  /**
   * Admin authenticated endpoint for Performance Monitoring Dashboard.
   */
  @Get('performance')
  @UseGuards(AuthGuard)
  async getPerformanceSummary(@Query('days') days?: string) {
    return this.analyticsService.getPerformanceSummary(days ? parseInt(days, 10) : 30);
  }
}
