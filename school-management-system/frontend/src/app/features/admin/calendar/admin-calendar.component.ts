
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CalendarApi } from '../../calendar/data/calendar.api';
import { CalendarEventRow, TimetableEntryRow } from '../../calendar/data/calendar.types';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

const DAY_OPTIONS = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
  { value: 6, label: 'Saturday' },
  { value: 7, label: 'Sunday' }
] as const;

const EVENT_TYPES: CalendarEventRow['event_type'][] = ['class', 'exam', 'meeting', 'holiday', 'deadline', 'activity'];

@Component({
  selector: 'app-admin-calendar',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="page-title">Calendar & Timetable</h2>
    <p class="page-subtitle">Control weekly class slots and one-off school events from a single operator view.</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }

    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ timetable.length }} timetable slots configured</p>
      <p class="page-toolbar-meta">{{ events.length }} calendar events scheduled</p>
    </div>

    <div class="mt-4 grid gap-4 xl:grid-cols-2">
      <form [formGroup]="timetableForm" (ngSubmit)="addTimetable()" class="app-card grid gap-3">
        <div>
          <h3 class="font-semibold">Add Timetable Slot</h3>
          <p class="page-toolbar-meta mt-1">Tie each class subject to a weekly lesson block.</p>
        </div>
        <select formControlName="class_subject_id" class="app-input">
          <option value="">Class Subject</option>
          @for (row of classSubjects; track row.id) {
            <option [value]="row.id">{{ classSubjectLabel(row.id) }}</option>
          }
        </select>
        <div class="grid gap-3 md:grid-cols-2">
          <select formControlName="day_of_week" class="app-input">
            <option [ngValue]="null">Day</option>
            @for (option of dayOptions; track option.value) {
              <option [ngValue]="option.value">{{ option.label }}</option>
            }
          </select>
          <input formControlName="period_label" placeholder="Period label" class="app-input" />
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <input type="time" formControlName="start_time" class="app-input" />
          <input type="time" formControlName="end_time" class="app-input" />
        </div>
        <input formControlName="room" placeholder="Room / location" class="app-input" />
        <button class="btn-primary justify-self-start" [disabled]="timetableForm.invalid || loading">Add Timetable Slot</button>
      </form>

      <form [formGroup]="eventForm" (ngSubmit)="addEvent()" class="app-card grid gap-3">
        <div>
          <h3 class="font-semibold">Add Calendar Event</h3>
          <p class="page-toolbar-meta mt-1">Publish deadlines, meetings, holidays, and school activities.</p>
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <input formControlName="title" placeholder="Event title" class="app-input" />
          <select formControlName="event_type" class="app-input">
            <option value="">Event type</option>
            @for (type of eventTypes; track type) {
              <option [value]="type">{{ type }}</option>
            }
          </select>
        </div>
        <textarea formControlName="description" placeholder="Description" rows="3" class="app-input"></textarea>
        <div class="grid gap-3 md:grid-cols-2">
          <input type="datetime-local" formControlName="starts_at" class="app-input" />
          <input type="datetime-local" formControlName="ends_at" class="app-input" />
        </div>
        <div class="grid gap-3 md:grid-cols-2">
          <input formControlName="location" placeholder="Location" class="app-input" />
          <select formControlName="class_id" class="app-input">
            <option value="">All classes</option>
            @for (classRow of classes; track classRow.id) {
              <option [value]="classRow.id">{{ classRow.class_name }}</option>
            }
          </select>
        </div>
        <select formControlName="target_role" class="app-input">
          <option value="">All roles</option>
          <option value="admin">Admin only</option>
          <option value="teacher">Teacher only</option>
          <option value="student">Student only</option>
        </select>
        <button class="btn-primary justify-self-start" [disabled]="eventForm.invalid || loading">Publish Event</button>
      </form>
    </div>

    @if (timetable.length) {
    <section class="app-card app-table-wrap mt-4">
      <h3 class="font-semibold mb-4">Weekly Timetable</h3>
      <table class="app-table">
        <thead>
          <tr class="text-left text-gray-500"><th>Day</th><th>Class Subject</th><th>Time</th><th>Room</th><th>Period</th><th></th></tr>
        </thead>
        <tbody>
          @for (row of timetable; track row.id) {
          <tr class="border-t">
            <td class="py-2">{{ dayLabel(row.day_of_week) }}</td>
            <td>{{ classSubjectLabel(row.class_subject_id) }}</td>
            <td>{{ timeRange(row.start_time, row.end_time) }}</td>
            <td>{{ row.room || '-' }}</td>
            <td>{{ row.period_label || '-' }}</td>
            <td><button type="button" class="btn-link-danger" (click)="removeTimetable(row.id)">Delete</button></td>
          </tr>
          }
        </tbody>
      </table>
    </section>
    }

    @if (events.length) {
    <section class="app-card app-table-wrap mt-4">
      <h3 class="font-semibold mb-4">Upcoming Events</h3>
      <table class="app-table">
        <thead>
          <tr class="text-left text-gray-500"><th>Event</th><th>Window</th><th>Scope</th><th>Location</th><th></th></tr>
        </thead>
        <tbody>
          @for (event of events; track event.id) {
          <tr class="border-t">
            <td class="py-2">
              <div class="font-medium">{{ event.title }}</div>
              <div class="page-toolbar-meta">{{ event.event_type }}{{ event.description ? ' • ' + event.description : '' }}</div>
            </td>
            <td>{{ event.starts_at }} to {{ event.ends_at }}</td>
            <td>{{ eventScope(event) }}</td>
            <td>{{ event.location || '-' }}</td>
            <td><button type="button" class="btn-link-danger" (click)="removeEvent(event.id)">Delete</button></td>
          </tr>
          }
        </tbody>
      </table>
    </section>
    }

    @if (!loading && !error && !timetable.length && !events.length) {
    <section class="app-card page-state">
      <p class="page-state-title">No calendar data yet</p>
      <p class="page-state-text">Create the first timetable slot or school event to start organizing teaching time.</p>
    </section>
    }
  `
})
export class AdminCalendarComponent implements OnInit {
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly calendarApi = inject(CalendarApi);
  private readonly fb = inject(FormBuilder);

  readonly dayOptions = DAY_OPTIONS;
  readonly eventTypes = EVENT_TYPES;

  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  timetable: TimetableEntryRow[] = [];
  events: CalendarEventRow[] = [];
  loading = true;
  error = '';
  success = '';

  readonly timetableForm = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    day_of_week: [null as number | null, [Validators.required]],
    start_time: ['', [Validators.required]],
    end_time: ['', [Validators.required]],
    room: [''],
    period_label: ['']
  });

  readonly eventForm = this.fb.group({
    title: ['', [Validators.required]],
    description: [''],
    event_type: ['', [Validators.required]],
    starts_at: ['', [Validators.required]],
    ends_at: ['', [Validators.required]],
    location: [''],
    class_id: [''],
    target_role: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const [classes, subjects, classSubjects, timetable, events] = await Promise.all([
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.classSubjectsApi.list(),
        this.calendarApi.listTimetable(),
        this.calendarApi.listEvents()
      ]);

      this.classes = classes;
      this.subjects = subjects;
      this.classSubjects = classSubjects;
      this.timetable = timetable;
      this.events = events;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load calendar workspace';
    } finally {
      this.loading = false;
    }
  }

  async addTimetable(): Promise<void> {
    if (this.timetableForm.invalid) {
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.timetableForm.getRawValue();
      await this.calendarApi.createTimetableEntry({
        class_subject_id: payload.class_subject_id as string,
        day_of_week: Number(payload.day_of_week),
        start_time: payload.start_time as string,
        end_time: payload.end_time as string,
        room: payload.room || null,
        period_label: payload.period_label || null
      });
      this.timetableForm.reset({ class_subject_id: '', day_of_week: null, start_time: '', end_time: '', room: '', period_label: '' });
      await this.load();
      this.success = 'Timetable slot created.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create timetable slot';
    } finally {
      this.loading = false;
    }
  }

  async addEvent(): Promise<void> {
    if (this.eventForm.invalid) {
      return;
    }

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.eventForm.getRawValue();
      await this.calendarApi.createEvent({
        title: payload.title as string,
        description: payload.description || null,
        event_type: payload.event_type as CalendarEventRow['event_type'],
        starts_at: this.toIso(payload.starts_at as string),
        ends_at: this.toIso(payload.ends_at as string),
        location: payload.location || null,
        class_id: payload.class_id || null,
        target_role: (payload.target_role || null) as CalendarEventRow['target_role']
      });
      this.eventForm.reset({ title: '', description: '', event_type: '', starts_at: '', ends_at: '', location: '', class_id: '', target_role: '' });
      await this.load();
      this.success = 'Calendar event created.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create calendar event';
    } finally {
      this.loading = false;
    }
  }

  async removeTimetable(id: string): Promise<void> {
    try {
      this.error = '';
      this.success = '';
      await this.calendarApi.removeTimetableEntry(id);
      await this.load();
      this.success = 'Timetable slot removed.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to remove timetable slot';
    }
  }

  async removeEvent(id: string): Promise<void> {
    try {
      this.error = '';
      this.success = '';
      await this.calendarApi.removeEvent(id);
      await this.load();
      this.success = 'Calendar event removed.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to remove calendar event';
    }
  }

  dayLabel(day: number): string {
    return this.dayOptions.find((option) => option.value === Number(day))?.label || 'Unknown';
  }

  classSubjectLabel(classSubjectId: string): string {
    const classSubject = this.classSubjects.find((row) => row.id === classSubjectId);
    if (!classSubject) {
      return classSubjectId;
    }

    const className = this.classes.find((row) => row.id === classSubject.class_id)?.class_name || 'Unknown class';
    const subjectName = this.subjects.find((row) => row.id === classSubject.subject_id)?.subject_name || 'Unknown subject';
    return `${className} - ${subjectName}`;
  }

  timeRange(start: string, end: string): string {
    return `${start.slice(0, 5)} - ${end.slice(0, 5)}`;
  }

  eventScope(event: CalendarEventRow): string {
    const role = event.target_role || 'all roles';
    const className = event.class_id ? this.classes.find((row) => row.id === event.class_id)?.class_name || event.class_id : 'all classes';
    return `${role} • ${className}`;
  }

  private toIso(value: string): string {
    return new Date(value).toISOString();
  }
}
