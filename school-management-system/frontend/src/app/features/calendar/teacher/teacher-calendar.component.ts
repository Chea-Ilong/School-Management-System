import { Component } from '@angular/core';
import { ScheduleComponent } from '../components/schedule.component';

@Component({
  selector: 'app-teacher-calendar',
  standalone: true,
  imports: [ScheduleComponent],
  template: `<app-schedule audience="teacher" />`
})
export class TeacherCalendarComponent {}
