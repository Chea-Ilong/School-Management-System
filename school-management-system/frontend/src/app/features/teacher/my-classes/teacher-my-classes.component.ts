import { Component, OnInit, inject } from '@angular/core';

import { ClassRow, ClassSubjectRow, SubjectRow, TeacherApiService } from '../services/teacher-api.service';

@Component({
  selector: 'app-teacher-my-classes',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">My Classes</h2>
    <p class="page-subtitle">See the class and subject combinations assigned to you.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading your teaching assignments</p>
      <p class="page-state-text">Checking classes and subjects assigned to you.</p>
    </section>
}

    @if (!loading && rows.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Class</th><th>Subject</th></tr></thead>
        <tbody>
          @for (row of rows; track row) {
<tr class="border-t">
            <td class="py-2">{{ className(row.class_id) }}</td>
            <td>{{ subjectName(row.subject_id) }}</td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !rows.length) {
<section class="app-card page-state">
      <p class="page-state-title">No class assignments yet</p>
      <p class="page-state-text">Assigned classes will appear here once an administrator links you to a subject.</p>
    </section>
}
  `
})
export class TeacherMyClassesComponent implements OnInit {
  private readonly api = inject(TeacherApiService);

  rows: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const me = await this.api.me();
      const teacherId = me.profile?.id;
      if (!teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [rows, classes, subjects] = await Promise.all([
        this.api.listClassSubjects(teacherId),
        this.api.listClasses(),
        this.api.listSubjects()
      ]);

      this.rows = rows;
      this.classes = classes;
      this.subjects = subjects;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load classes';
    } finally {
      this.loading = false;
    }
  }

  className(id: string): string {
    return this.classes.find((x) => x.id === id)?.class_name || id;
  }

  subjectName(id: string): string {
    return this.subjects.find((x) => x.id === id)?.subject_name || id;
  }
}
