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
    <h2 class="page-title">Parent / Guardian Dashboard</h2>
    <p class="page-subtitle">Monitor your linked students' progress.</p>
    
    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state mt-4">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && students.length) {
<div class="mt-4 grid gap-6">
      
      @for (student of students; track student) {
<div class="app-card">
        <h3 class="text-xl font-bold border-b pb-2 mb-4">{{ student.users?.full_name || 'Student' }} ({{ student.student_code }})</h3>
        
        <div class="grid md:grid-cols-2 gap-4">
          <!-- Grades Panel -->
          <div class="bg-brand-surface rounded p-4">
            <h4 class="font-bold text-gray-700 mb-3">Recent Grades</h4>
            
            @if (studentGrades[student.id]?.length) {
<div class="space-y-2">
               @for (g of studentGrades[student.id]; track g) {
<div class="flex justify-between border-b pb-1 text-sm">
                  <span>{{ g.assignments?.title || 'Assignment' }}</span>
                  <span class="font-bold text-brand-primary">{{ g.score }}%</span>
               </div>
}
            </div>
}
            @if (!studentGrades[student.id]?.length) {
<p class="text-sm text-gray-500 italic">No grades recorded.</p>
}
          </div>

          <!-- Attendance Panel -->
          <div class="bg-brand-surface rounded p-4">
            <h4 class="font-bold text-gray-700 mb-3">Attendance Records</h4>
            
            @if (studentAttendance[student.id]?.length) {
<div class="space-y-2">
               @for (a of studentAttendance[student.id]; track a) {
<div class="flex justify-between border-b pb-1 text-sm">
                  <span>{{ a.date | date }}</span>
                  <span class="font-medium capitalize" [ngClass]="{
                    'text-green-600': a.status === 'present',
                    'text-red-600': a.status === 'absent',
                    'text-yellow-600': a.status === 'late'
                  }">{{ a.status }}</span>
               </div>
}
            </div>
}
            @if (!studentAttendance[student.id]?.length) {
<p class="text-sm text-gray-500 italic">No attendance records.</p>
}
          </div>
        </div>
      </div>
}
      
    </div>
}

    @if (!loading && !error && !students.length) {
<section class="app-card page-state mt-4">
      <p class="page-state-title">No linked students found</p>
      <p class="page-state-text">Your account hasn't been linked to any students by the administrator yet.</p>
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
