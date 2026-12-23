import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';
import { ReportCardsApi } from '../../report-cards/data/report-cards.api';
import { ChildReportCard } from '../../report-cards/data/report-cards.types';
import jsPDF from 'jspdf';

@Component({
  selector: 'app-child-report-cards',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2 class="page-title">Child Report Cards</h2>
    <p class="page-subtitle mb-4">View published report cards.</p>

    <div class="mb-6 bg-brand-surface p-4 rounded border flex items-center gap-4">
      <label class="font-bold text-gray-700">Student:</label>
      <select class="app-input flex-1 max-w-xs" [(ngModel)]="selectedStudentId" (change)="loadData()">
        <option value="" disabled>-- Select a Child --</option>
        @for (s of students; track s) {
<option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
}
      </select>
    </div>

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && records.length) {
<section class="app-card app-table-wrap">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500 text-sm"><th>Term</th><th>Overall Average</th><th>Teacher Comment</th><th></th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2">{{ item.term_label }} ({{ item.academic_year }})</td>
            <td class="font-bold">{{ item.overall_average }}%</td>
            <td class="text-sm italic text-gray-600">{{ item.teacher_comment || '-' }}</td>
            <td><button class="btn-secondary" (click)="downloadPdf(item)">PDF</button></td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No report cards yet</p>
    </section>
}
  `
})
export class ChildReportCardsComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly reportCardsApi = inject(ReportCardsApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildReportCard[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.parentsApi.listMyChildren();
      if (this.students.length > 0) {
        this.selectedStudentId = this.students[0].id;
        await this.loadData();
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load students';
    }
  }

  async loadData() {
    if (!this.selectedStudentId) return;
    try {
      this.loading = true;
      this.error = '';
      const rows = await this.reportCardsApi.listForChild(this.selectedStudentId);
      this.records = rows.filter(r => r.status === 'published');
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load report cards';
    } finally {
      this.loading = false;
    }
  }

  downloadPdf(record: ChildReportCard): void {
    const student = this.students.find((row) => row.id === this.selectedStudentId);
    const studentName = student?.users?.full_name || 'Student';

    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('Student Report Card', 14, 18);
    doc.setFontSize(12);
    doc.text(`Name: ${studentName}`, 14, 30);
    doc.text(`Term: ${record.term_label}`, 14, 38);
    doc.text(`Academic Year: ${record.academic_year}`, 14, 46);
    doc.text(`Overall Average: ${record.overall_average}%`, 14, 54);
    doc.text(`Status: ${record.status}`, 14, 62);
    doc.text('Teacher Comment:', 14, 74);
    doc.setFontSize(11);
    doc.text(String(record.teacher_comment || '-'), 14, 82, { maxWidth: 180 });

    const fileName = `report-card-${studentName.replace(/\s+/g, '-').toLowerCase()}-${record.term_label}-${record.academic_year}.pdf`;
    doc.save(fileName);
  }
}
