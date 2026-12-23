import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarApi } from '../data/calendar.api';
import { ChildCalendarEvent } from '../data/calendar.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-calendar',
  standalone: true,
  imports: [CommonModule, ChildPickerComponent],
  template: `
    <h2 class="page-title">Child calendar events</h2>
    <p class="page-subtitle">View academic and school calendar events</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading</p>
    </section>
}

    @if (!loading && records.length) {
<section class="app-card app-table-wrap">
      <table class="app-table">
        <thead><tr><th>Event</th><th>Type</th><th>Starts</th><th>Ends</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr>
            <td>
              <div class="font-medium">{{ item.title }}</div>
              <div class="text-mute">{{ item.description }}</div>
            </td>
            <td><span class="capitalize">{{ item.event_type }}</span></td>
            <td class="whitespace-nowrap">{{ item.starts_at | date: 'MMM d, y, h:mm a' }}</td>
            <td class="whitespace-nowrap">{{ item.ends_at | date: 'MMM d, y, h:mm a' }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No future events found</p>
    </section>
}
  `
})
export class ChildCalendarComponent extends ChildRecordsPage<ChildCalendarEvent> {
  private readonly calendarApi = inject(CalendarApi);
  protected readonly loadErrorMessage = 'Failed to load calendar events';

  protected fetchRecords(studentId: string): Promise<ChildCalendarEvent[]> {
    return this.calendarApi.listEventsForChild(studentId);
  }
}
