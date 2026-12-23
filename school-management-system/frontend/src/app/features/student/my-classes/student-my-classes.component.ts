import { Component, OnInit, inject } from '@angular/core';

import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { EnrollmentsApi } from '../../enrollments/data/enrollments.api';
import { EnrollmentRow } from '../../enrollments/data/enrollments.types';

@Component({
  selector: 'app-student-my-classes',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">My Classes</h2>
    <p class="page-subtitle">Review the classes you are currently enrolled in.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading your classes</p>
      <p class="page-state-text">Checking your current enrollments.</p>
    </section>
}

    @if (!loading && enrollments.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Class</th><th>Grade</th><th>Year</th></tr></thead>
        <tbody>
          @for (e of enrollments; track e) {
<tr class="border-t"><td class="py-2">{{ className(e.class_id) }}</td><td>{{ classGrade(e.class_id) }}</td><td>{{ classYear(e.class_id) }}</td></tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !enrollments.length) {
<section class="app-card page-state">
      <p class="page-state-title">No classes yet</p>
      <p class="page-state-text">Your schedule will appear here after an administrator enrolls you.</p>
    </section>
}
  `
})
export class StudentMyClassesComponent implements OnInit {
  private readonly enrollmentsApi = inject(EnrollmentsApi);
  private readonly classesApi = inject(ClassesApi);

  enrollments: EnrollmentRow[] = [];
  classes: ClassRow[] = [];
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const [enrollments, classes] = await Promise.all([this.enrollmentsApi.list(), this.classesApi.list()]);
      this.enrollments = enrollments;
      this.classes = classes;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load classes';
    } finally {
      this.loading = false;
    }
  }

  className(id: string): string {
    return this.classes.find((x) => x.id === id)?.class_name || id;
  }

  classGrade(id: string): string {
    return this.classes.find((x) => x.id === id)?.grade_level || '-';
  }

  classYear(id: string): string {
    return this.classes.find((x) => x.id === id)?.academic_year || '-';
  }
}
