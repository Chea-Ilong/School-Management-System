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
    <h2 class="page-title">Child Calendar Events</h2>
    <p class="page-subtitle mb-4">View academic and school calendar events.</p>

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
        <thead><tr class="text-left text-gray-500 text-sm"><th>Event</th><th>Type</th><th>Starts</th><th>Ends</th></tr></thead>
        <tbody>
          @for (item of records; track item) {
<tr class="border-t">
            <td class="py-2">
              <div class="font-medium">{{ item.title }}</div>
              <div class="text-xs text-gray-500">{{ item.description }}</div>
            </td>
            <td><span class="status-pill text-xs capitalize">{{ item.event_type }}</span></td>
            <td class="text-sm whitespace-nowrap">{{ item.starts_at | date:'medium' }}</td>
            <td class="text-sm whitespace-nowrap">{{ item.ends_at | date:'medium' }}</td>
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
