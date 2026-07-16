import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { ParentApiService, ParentStudentRow, ParentStudentTimetableEntry } from '../services/parent-api.service';

@Component({
  selector: 'app-child-timetable',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2 class="page-title">Child Timetable</h2>
    <p class="page-subtitle mb-4">View your child's weekly schedule.</p>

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
        <thead><tr class="text-left text-gray-500 text-sm"><th>Day</th><th>Start</th><th>End</th><th>Room</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2 font-medium">{{ getDay(item.day_of_week) }}</td>
            <td>{{ formatTime(item.start_time) }}</td>
            <td>{{ formatTime(item.end_time) }}</td>
            <td>{{ item.room || '-' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No timetable entries found</p>
    </section>
}
  `
})
export class ChildTimetableComponent implements OnInit {
  private readonly api = inject(ParentApiService);
  students: ParentStudentRow[] = [];
  selectedStudentId = '';
  records: ParentStudentTimetableEntry[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.api.getMyStudents();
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
      this.records = await this.api.getStudentTimetable(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load timetable entries';
    } finally {
      this.loading = false;
    }
  }

  getDay(dayOfWeek: number): string {
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[dayOfWeek] || `Day ${dayOfWeek}`;
  }

  formatTime(timeString: string): string {
    if (!timeString) return '';
    const parts = timeString.split(':');
    if (parts.length >= 2) return `${parts[0]}:${parts[1]}`;
    return timeString;
  }
}
