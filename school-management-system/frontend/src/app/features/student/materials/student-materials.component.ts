
import { Component, OnInit, inject } from '@angular/core';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { MaterialsApi } from '../../materials/data/materials.api';
import { StudentMaterialRow } from '../../materials/data/materials.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-student-materials',
  standalone: true,
  imports: [],
  template: `
    <h2 class="page-title">Course Materials</h2>
    <p class="page-subtitle">Open study links and resources shared for your enrolled classes.</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-title">Loading materials</p>
      <p class="page-state-text">Collecting materials from the subjects attached to your classes.</p>
    </section>
}

    @if (!loading && materials.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr class="text-left text-gray-500"><th>Title</th><th>Class</th><th>Subject</th><th>Links</th><th>Files</th></tr></thead>
        <tbody>
          @for (material of materials; track material) {
<tr class="border-t">
            <td class="py-2">{{ material.title }}</td>
            <td>{{ materialClass(material.class_subject_id) }}</td>
            <td>{{ materialSubject(material.class_subject_id) }}</td>
            <td>
              @if (material.resource_url) {
<a [href]="material.resource_url" target="_blank" rel="noreferrer" class="btn-link">Open</a>
}
              @if (!material.resource_url) {
<span>Inline note only</span>
}
            </td>
            <td>
              @if (material.files?.length) {
<div>
                @for (file of material.files; track file) {
<a [href]="file.signed_url || '#'" target="_blank" rel="noreferrer" class="btn-link mr-3">{{ file.original_name }}</a>
}
              </div>
}
@else {
-
}
              
            </td>
          </tr>
}
        </tbody>
      </table>
    </section>
}

    @if (!loading && !error && !materials.length) {
<section class="app-card page-state">
      <p class="page-state-title">No materials yet</p>
      <p class="page-state-text">Study links and notes from your teachers will appear here.</p>
    </section>
}
  `
})
export class StudentMaterialsComponent implements OnInit {
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly materialsApi = inject(MaterialsApi);

  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  materials: StudentMaterialRow[] = [];
  error = '';
  loading = true;

  async ngOnInit(): Promise<void> {
    try {
      const [classSubjects, classes, subjects, materials] = await Promise.all([
        this.classSubjectsApi.list(),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.materialsApi.listForCurrentStudent()
      ]);

      this.classSubjects = classSubjects;
      this.classes = classes;
      this.subjects = subjects;
      this.materials = materials;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load materials';
    } finally {
      this.loading = false;
    }
  }

  materialClass(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return this.classes.find((item) => item.id === row?.class_id)?.class_name || '-';
  }

  materialSubject(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return this.subjects.find((item) => item.id === row?.subject_id)?.subject_name || '-';
  }
}
