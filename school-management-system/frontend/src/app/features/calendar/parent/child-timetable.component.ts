import { Component, inject } from '@angular/core';

import { CalendarApi } from '../data/calendar.api';
import { ChildTimetableEntry } from '../data/calendar.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-timetable',
  standalone: true,
  imports: [ChildPickerComponent],
  template: `
    <h2 class="page-title">Child Timetable</h2>
    <p class="page-subtitle mb-4">View your child's weekly schedule.</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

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
export class ChildTimetableComponent extends ChildRecordsPage<ChildTimetableEntry> {
  private readonly calendarApi = inject(CalendarApi);
  protected readonly loadErrorMessage = 'Failed to load timetable entries';

  protected fetchRecords(studentId: string): Promise<ChildTimetableEntry[]> {
    return this.calendarApi.listTimetableForChild(studentId);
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
