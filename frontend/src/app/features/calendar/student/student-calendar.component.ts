import { Component } from '@angular/core';
import { ScheduleComponent } from '../components/schedule.component';

@Component({
  selector: 'app-student-calendar',
  standalone: true,
  imports: [ScheduleComponent],
  template: `<app-schedule audience="student" />`
})
export class StudentCalendarComponent {}
