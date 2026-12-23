import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { DiscussionMessageRow, DiscussionThreadRow } from './discussions.types';

@Injectable({ providedIn: 'root' })
export class DiscussionsApi extends FeatureApi {
  list(): Promise<DiscussionThreadRow[]> {
    return this.get('/discussions', TTL_SHORT);
  }

  getThread(id: string): Promise<DiscussionThreadRow> {
    return this.get(`/discussions/${id}`, TTL_SHORT);
  }

  createThread(payload: Pick<DiscussionThreadRow, 'class_subject_id' | 'title' | 'body'>): Promise<DiscussionThreadRow> {
    return this.post('/discussions', payload);
  }

  createMessage(threadId: string, message: string): Promise<DiscussionMessageRow> {
    return this.post(`/discussions/${threadId}/messages`, { message });
  }

  setLocked(id: string, locked: boolean): Promise<DiscussionThreadRow> {
    return this.put(`/discussions/${id}/lock`, { locked });
  }
}
