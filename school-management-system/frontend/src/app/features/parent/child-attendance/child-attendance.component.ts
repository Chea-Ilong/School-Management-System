import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AttendanceApi } from '../../attendance/data/attendance.api';
import { ChildAttendance } from '../../attendance/data/attendance.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-child-attendance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <h2 class="page-title">Child Attendance</h2>
    <p class="page-subtitle mb-4">View your child's attendance records.</p>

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
        <thead><tr class="text-left text-gray-500 text-sm"><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2">{{ item.date | date }}</td>
            <td>
              <span class="status-pill capitalize" [ngClass]="{
                'bg-green-100 text-green-800': item.status === 'present',
                'bg-red-100 text-red-800': item.status === 'absent',
                'bg-yellow-100 text-yellow-800': item.status === 'late',
                'bg-brand-primary/10 text-brand-primary': item.status === 'excused'
              }">{{ item.status }}</span>
            </td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No attendance records</p>
    </section>
}
  `
})
export class ChildAttendanceComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly attendanceApi = inject(AttendanceApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildAttendance[] = [];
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
      this.records = await this.attendanceApi.listForChild(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load attendance records';
    } finally {
      this.loading = false;
    }
  }
}
