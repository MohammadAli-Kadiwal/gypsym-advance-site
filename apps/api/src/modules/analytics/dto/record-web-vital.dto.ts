import {
  IsArray,
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export const ALLOWED_METRICS = ['LCP', 'INP', 'CLS', 'FCP', 'TTFB', 'LOAD_TIME'] as const;
export const ALLOWED_RATINGS = ['good', 'needs-improvement', 'poor'] as const;
export const ALLOWED_DEVICES = ['mobile', 'desktop', 'tablet'] as const;

export class WebVitalItemDto {
  @IsString()
  @IsIn(ALLOWED_METRICS)
  metricName!: string;

  @IsNumber()
  @Min(0)
  @Max(600000)
  value!: number;

  @IsString()
  @IsIn(ALLOWED_RATINGS)
  rating!: string;

  @IsOptional()
  @IsNumber()
  delta?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  metricId?: string;

  @IsString()
  @MaxLength(500)
  pageUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  navigationType?: string;

  @IsOptional()
  @IsString()
  @IsIn(ALLOWED_DEVICES)
  deviceType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  connectionType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  cacheStatus?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  swVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  appVersion?: string;

  @IsOptional()
  @IsBoolean()
  pwaInstalled?: boolean;
}

export class RecordWebVitalsBatchDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WebVitalItemDto)
  metrics!: WebVitalItemDto[];
}
