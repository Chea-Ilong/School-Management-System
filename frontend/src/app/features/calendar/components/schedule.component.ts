import { DatePipe } from '@angular/common';

import { Component, Input, OnInit, inject } from '@angular/core';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { CalendarApi } from '../data/calendar.api';
import { TimetableEntryRow, VisibleCalendarEventRow } from '../data/calendar.types';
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

type ScheduleAudience = 'teacher' | 'student';

const COPY = {
  teacher: {
    subtitle: 'Review your weekly teaching schedule and upcoming school events in one place',
    loadingTitle: 'Loading your schedule',
    loadingText: 'Collecting assigned class slots and visible events',
    emptyDay: 'No lessons',
    emptyTitle: 'No timetable published yet',
    emptyText: 'An administrator still needs to publish teaching slots for your assigned classes'
  },
  student: {
    subtitle: 'See when your classes run and keep up with deadlines, meetings, and school events',
    loadingTitle: 'Loading your calendar',
    loadingText: 'Checking enrolled classes, weekly slots, and visible events',
    emptyDay: 'No lessons',
    emptyTitle: 'No timetable available yet',
    emptyText: 'Your weekly class schedule will appear here once an administrator publishes it'
  }
} as const;

@Component({
  selector: 'app-schedule',
  standalone: true,
  imports: [DatePipe],
  host: { class: 'block' },
  template: `
    <h2 class="page-title">Calendar & timetable</h2>
    <p class="page-subtitle">{{ copy.subtitle }}</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">{{ copy.loadingTitle }}</p>
      <p class="page-state-text">{{ copy.loadingText }}</p>
    </section>
}

    @if (!loading && !error) {
<div class="mt-4 grid gap-4 xl:grid-cols-[1.3fr,0.9fr]">
      <section class="app-card">
        <div class="flex items-center justify-between gap-3">
          <h3 class="section-title">Weekly timetable</h3>
          <span class="page-toolbar-meta">{{ timetable.length }} lessons</span>
        </div>

        @if (timetable.length) {
<div class="mt-4 grid gap-4 md:grid-cols-2">
          @for (day of dayOptions; track day) {
<article class="app-panel">
            <h4 class="font-semibold">{{ day.label }}</h4>
            @if (entriesForDay(day.value).length) {
<ul class="app-list mt-3">
              @for (row of entriesForDay(day.value); track row) {
<li>
                <div class="font-medium">{{ timeRange(row.start_time, row.end_time) }}</div>
                <div class="page-toolbar-meta">{{ classSubjectLabel(row.class_subject_id) }}{{ row.room ? ' · ' + row.room : '' }}{{ row.period_label ? ' · ' + row.period_label : '' }}</div>
              </li>
}
            </ul>
}
@else {

              <p class="page-toolbar-meta mt-3">{{ copy.emptyDay }}</p>

}

          </article>
}
        </div>
}
@else {

      <section class="page-state mt-4">
        <p class="page-state-title">{{ copy.emptyTitle }}</p>
        <p class="page-state-text">{{ copy.emptyText }}</p>
      </section>

}
      </section>

      <section class="app-card">
        <div class="flex items-center justify-between gap-3">
          <h3 class="section-title">Upcoming events</h3>
          <span class="page-toolbar-meta">{{ events.length }} events</span>
        </div>
        @if (events.length) {
<ul class="app-list mt-4">
          @for (event of events; track event) {
<li>
            <div class="font-medium">{{ event.title }}</div>
            <div class="page-toolbar-meta"><span class="capitalize">{{ event.event_type }}</span> · {{ event.starts_at | date: 'MMM d, h:mm a' }} to {{ event.ends_at | date: 'MMM d, h:mm a' }}</div>
            <div class="page-toolbar-meta">{{ event.location || 'No location' }} · {{ eventScope(event) }}</div>
          </li>
}
        </ul>
}
@else {

      <p class="page-toolbar-meta mt-4">No events coming up</p>

}
      </section>
    </div>
}
  `
})
export class ScheduleComponent implements OnInit {
  @Input({ required: true }) audience!: ScheduleAudience;

  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly calendarApi = inject(CalendarApi);

  readonly dayOptions = DAY_OPTIONS;

  get copy() {
    return COPY[this.audience];
  }

  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  timetable: TimetableEntryRow[] = [];
  events: VisibleCalendarEventRow[] = [];
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      let teacherId = '';
      if (this.audience === 'teacher') {
        teacherId = (await this.currentUserApi.me()).profile?.id || '';
        if (!teacherId) {
          this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
          return;
        }
      }

      const [classSubjects, classes, subjects, timetable, events] = await Promise.all([
        teacherId ? this.classSubjectsApi.listByTeacher(teacherId) : this.classSubjectsApi.list(),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.calendarApi.listTimetable(),
        this.calendarApi.listVisibleEvents()
      ]);

      this.classSubjects = classSubjects;
      this.classes = classes;
      this.subjects = subjects;
      this.timetable = timetable;
      this.events = events;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load calendar';
    } finally {
      this.loading = false;
    }
  }

  entriesForDay(day: number): TimetableEntryRow[] {
    return this.timetable.filter((row) => Number(row.day_of_week) === day);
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

  eventScope(event: VisibleCalendarEventRow): string {
    const className = event.class_id ? this.classes.find((row) => row.id === event.class_id)?.class_name || event.class_id : 'All classes';
    return `${event.target_role ? `${event.target_role}s` : 'Everyone'} · ${className}`;
  }
}
