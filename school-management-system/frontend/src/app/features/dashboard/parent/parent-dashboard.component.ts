import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AttendanceApi } from '../../attendance/data/attendance.api';
import { ChildAttendance } from '../../attendance/data/attendance.types';
import { GradesApi } from '../../grades/data/grades.api';
import { ChildGrade } from '../../grades/data/grades.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-parent-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <h2 class="page-title">Parent / guardian dashboard</h2>
    <p class="page-subtitle">Monitor your linked students' progress</p>

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state mt-4">
      <p class="page-state-text">Loading</p>
    </section>
}

    @if (!loading && students.length) {
    <div class="mt-4 grid gap-4">
      @for (student of students; track student.id) {
      <section class="app-card">
        <h3 class="section-title">{{ student.users?.full_name || 'Student' }} <span class="font-normal text-mute">{{ student.student_code }}</span></h3>
        <div class="mt-4 grid gap-x-10 gap-y-6 md:grid-cols-2">
          <div>
            <h4 class="text-soft">Recent grades</h4>
            <ul class="app-list">
              @for (g of studentGrades[student.id]; track $index) {
                <li class="app-row"><span>{{ g.assignments?.title || 'Assignment' }}</span><span class="font-semibold tabular-nums">{{ g.score }}%</span></li>
              } @empty {
                <li class="text-mute">No grades yet</li>
              }
            </ul>
          </div>
          <div>
            <h4 class="text-soft">Attendance</h4>
            <ul class="app-list">
              @for (a of studentAttendance[student.id]; track $index) {
                <li class="app-row"><span>{{ a.date | date }}</span><span class="status" [attr.data-status]="a.status">{{ a.status }}</span></li>
              } @empty {
                <li class="text-mute">No attendance yet</li>
              }
            </ul>
          </div>
        </div>
      </section>
      }
    </div>
    }

    @if (!loading && !error && !students.length) {
<section class="app-card page-state mt-4">
      <p class="page-state-title">No linked students found</p>
      <p class="page-state-text">Your account hasn't been linked to any students by the administrator yet</p>
    </section>
}
  `
})
export class ParentDashboardComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly gradesApi = inject(GradesApi);
  private readonly attendanceApi = inject(AttendanceApi);

  loading = true;
  error = '';
  students: ParentLinkedStudentRow[] = [];
  studentGrades: Record<string, ChildGrade[]> = {};
  studentAttendance: Record<string, ChildAttendance[]> = {};

  async ngOnInit(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.students = await this.parentsApi.listMyChildren();

      // Load data for all students concurrently
      await Promise.all(this.students.map(async s => {
         const [grades, attendance] = await Promise.all([
            this.gradesApi.listForChild(s.id),
            this.attendanceApi.listForChild(s.id)
         ]);
         this.studentGrades[s.id] = grades;
         this.studentAttendance[s.id] = attendance;
      }));

    } catch (e) {
      this.error = e instanceof Error ? e.message : 'Error loading dashboard';
    } finally {
      this.loading = false;
    }
  }
}
