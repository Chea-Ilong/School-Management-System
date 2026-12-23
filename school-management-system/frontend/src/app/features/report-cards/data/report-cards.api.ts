import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { ChildReportCard, ReportCardGeneratePayload, ReportCardRow, ReportCardSummaryRow } from './report-cards.types';

@Injectable({ providedIn: 'root' })
export class ReportCardsApi extends FeatureApi {
  list(): Promise<ReportCardRow[]> {
    return this.get('/report-cards', TTL_SHORT);
  }

  listSummaries(): Promise<ReportCardSummaryRow[]> {
    return this.get('/report-cards', TTL_SHORT);
  }

  generate(payload: ReportCardGeneratePayload): Promise<ReportCardRow> {
    return this.post('/report-cards', payload);
  }

  publish(id: string, admin_comment?: string): Promise<ReportCardRow> {
    return this.put(`/report-cards/${id}/publish`, { admin_comment });
  }

  getTranscript(studentId: string): Promise<ReportCardRow[]> {
    return this.get(`/report-cards/transcript/${studentId}`, TTL_SHORT);
  }

  getTranscriptSummaries(studentId: string): Promise<ReportCardSummaryRow[]> {
    return this.get(`/report-cards/transcript/${studentId}`, TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildReportCard[]> {
    return this.get(`/parents/students/${studentId}/report-cards`);
  }
}
