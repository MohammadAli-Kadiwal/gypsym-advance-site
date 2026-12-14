import { Injectable } from '@nestjs/common';
import { Subject, Observable } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export interface AdminRealtimeEvent {
  entity: string;
  action: 'created' | 'updated' | 'deleted' | 'reordered' | 'bulk';
  id?: string;
  slug?: string;
  updatedAt: string;
  actorId?: string;
  meta?: Record<string, any>;
}

@Injectable()
export class RealtimeService {
  private readonly events$ = new Subject<AdminRealtimeEvent>();

  emit(event: Omit<AdminRealtimeEvent, 'updatedAt'> & { updatedAt?: string }): void {
    this.events$.next({
      ...event,
      updatedAt: event.updatedAt || new Date().toISOString(),
    });
  }

  stream(): Observable<MessageEvent> {
    return this.events$.asObservable().pipe(
      map((payload) => ({
        data: JSON.stringify(payload),
        type: 'admin-update',
      }) as MessageEvent),
    );
  }

  streamForEntities(entities?: string[]): Observable<MessageEvent> {
    if (!entities || entities.length === 0) {
      return this.stream();
    }
    const allowed = new Set(entities);
    return this.events$.asObservable().pipe(
      filter((ev) => allowed.has(ev.entity)),
      map((payload) => ({
        data: JSON.stringify(payload),
        type: 'admin-update',
      }) as MessageEvent),
    );
  }
}
