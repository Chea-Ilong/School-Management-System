import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi, PaginatedResult } from '../../../core/services/feature-api';
import { AnnouncementRow, ChildAnnouncement } from './announcements.types';

@Injectable({ providedIn: 'root' })
export class AnnouncementsApi extends FeatureApi {
  list(): Promise<AnnouncementRow[]> {
    return this.get('/announcements', TTL_SHORT);
  }

  listPage(page = 1, limit = 10): Promise<PaginatedResult<AnnouncementRow>> {
    return this.getPage('/announcements', page, limit, TTL_SHORT);
  }

  create(payload: Partial<AnnouncementRow>): Promise<AnnouncementRow> {
    return this.post('/announcements', payload);
  }

  remove(id: string): Promise<AnnouncementRow> {
    return this.delete(`/announcements/${id}`);
  }

  listForChild(studentId: string): Promise<ChildAnnouncement[]> {
    return this.get(`/parents/students/${studentId}/announcements`);
  }
}
