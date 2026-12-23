import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import {
  CalendarEventRow,
  ChildCalendarEvent,
  ChildTimetableEntry,
  TimetableEntryRow,
  VisibleCalendarEventRow
} from './calendar.types';

@Injectable({ providedIn: 'root' })
export class CalendarApi extends FeatureApi {
  listTimetable(): Promise<TimetableEntryRow[]> {
    return this.get('/timetable', TTL_SHORT);
  }

  createTimetableEntry(payload: Partial<TimetableEntryRow>): Promise<TimetableEntryRow> {
    return this.post('/timetable', payload);
  }

  removeTimetableEntry(id: string): Promise<TimetableEntryRow> {
    return this.delete(`/timetable/${id}`);
  }

  listEvents(): Promise<CalendarEventRow[]> {
    return this.get('/calendar-events', TTL_SHORT);
  }

  listVisibleEvents(): Promise<VisibleCalendarEventRow[]> {
    return this.get('/calendar-events', TTL_SHORT);
  }

  createEvent(payload: Partial<CalendarEventRow>): Promise<CalendarEventRow> {
    return this.post('/calendar-events', payload);
  }

  removeEvent(id: string): Promise<CalendarEventRow> {
    return this.delete(`/calendar-events/${id}`);
  }

  listTimetableForChild(studentId: string): Promise<ChildTimetableEntry[]> {
    return this.get(`/parents/students/${studentId}/timetable`);
  }

  listEventsForChild(studentId: string): Promise<ChildCalendarEvent[]> {
    return this.get(`/parents/students/${studentId}/calendar-events`);
  }
}
