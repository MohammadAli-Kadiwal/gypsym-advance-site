import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import type { Request } from 'express';
import { RealtimeService } from './realtime.service';
import { MemoryCacheService } from '../cache/memory-cache.service';

const MUTATION_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function deriveEntity(path: string): string | null {
  const clean = path.split('?')[0] || '';
  if (
    clean.includes('/auth/') ||
    clean.includes('/analytics/') ||
    clean.includes('/events/') ||
    clean.includes('/recaptcha/') ||
    clean.endsWith('/testimonial-item')
  ) {
    return null;
  }

  if (clean.includes('/sections/')) return 'cms.section';
  if (clean.includes('/pages')) return 'page';
  if (clean.includes('/services')) return 'service';
  if (clean.includes('/clients')) return 'client';
  if (clean.includes('/partners')) return 'partner';
  if (clean.includes('/blog')) return 'blog';
  if (clean.includes('/team')) return 'team';
  if (clean.includes('/bookings')) return 'booking';
  if (clean.includes('/inquiries')) return 'inquiry';
  if (clean.includes('/portfolio')) return 'portfolio';
  if (clean.includes('/users')) return 'user';
  if (clean.includes('/branding')) return 'branding';
  if (clean.includes('/settings') || clean.includes('/socials') || clean.includes('/navigation') || clean.includes('/footer')) {
    return 'settings';
  }
  if (clean.includes('/seo')) return 'seo';
  if (clean.includes('/media')) return 'media';
  return 'cms';
}

function deriveAction(method: string, path: string): 'created' | 'updated' | 'deleted' | 'reordered' | 'bulk' {
  if (path.includes('bulk-delete') || method === 'DELETE') return 'deleted';
  if (path.includes('reorder')) return 'reordered';
  if (path.includes('bulk-')) return 'bulk';
  if (method === 'POST') return 'created';
  return 'updated';
}

@Injectable()
export class RealtimeBroadcastInterceptor implements NestInterceptor {
  constructor(
    private readonly realtime: RealtimeService,
    private readonly cache: MemoryCacheService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request & { user?: any }>();
    const method = (req.method || 'GET').toUpperCase();
    if (!MUTATION_METHODS.has(method)) {
      return next.handle();
    }

    const url = req.originalUrl || req.url || '';
    const entity = deriveEntity(url);
    if (!entity) {
      return next.handle();
    }

    return next.handle().pipe(
      tap((result) => {
        if (
          entity !== 'inquiry' &&
          entity !== 'booking' &&
          entity !== 'user'
        ) {
          this.cache.deleteByPrefix('cms:');
          this.cache.deleteByPrefix('page:');
        } else {
          this.cache.delete('cms:dashboard_metrics');
        }

        const actorId = req.user?.id || req.user?.sub;
        const id = result?.id || req.params?.id || req.params?.slug;
        this.realtime.emit({
          entity,
          action: deriveAction(method, url),
          id: typeof id === 'string' ? id : undefined,
          actorId: typeof actorId === 'string' ? actorId : undefined,
        });
      }),
    );
  }
}
