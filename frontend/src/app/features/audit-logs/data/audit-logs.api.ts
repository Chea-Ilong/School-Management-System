import { Injectable } from '@angular/core';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { AuditLogFilters, AuditLogRow } from './audit-logs.types';

@Injectable({ providedIn: 'root' })
export class AuditLogsApi extends FeatureApi {
  list(filters: AuditLogFilters): Promise<PaginatedResult<AuditLogRow>> {
    const query = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && String(value).length > 0) {
        query.set(key, String(value));
      }
    });

    return this.get(`/audit-logs${query.size ? `?${query.toString()}` : ''}`, 5_000);
  }
}
