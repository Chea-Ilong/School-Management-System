
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { CurrentUserApi } from '../../../core/services/current-user.api';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { MaterialsApi } from '../data/materials.api';
import { MaterialRow } from '../data/materials.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-teacher-materials',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="page-title">Course materials</h2>
    <p class="page-subtitle">Publish lesson links, reading packs, or reference material for your assigned classes</p>
    @if (error) {
<p class="page-error">{{ error }}</p>
}
    @if (success) {
<p class="page-success">{{ success }}</p>
}

    <form [formGroup]="form" (ngSubmit)="submit()" class="app-card mt-4 grid gap-4 md:grid-cols-3">
      <label class="field">
        <span>Class and subject</span>
        <select formControlName="class_subject_id" class="app-input">
          <option value="">Choose a class and subject</option>
          @for (cs of classSubjects; track cs) {
<option [value]="cs.id">{{ className(cs.class_id) }} - {{ subjectName(cs.subject_id) }}</option>
}
        </select>
      </label>
      <label class="field">
        <span>Title</span>
        <input formControlName="title" class="app-input" />
      </label>
      <label class="field">
        <span>Description</span>
        <input formControlName="description" class="app-input" />
      </label>
      <label class="field">
        <span>Link</span>
        <input formControlName="resource_url" class="app-input" />
      </label>
      <label class="field">
        <span>Files (optional)</span>
        <input type="file" multiple (change)="onFilesSelected($event)" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Publish</button>
    </form>
    @if (selectedFiles.length) {
<p class="page-toolbar-meta mt-2">Files selected: {{ selectedFiles.length }}</p>
}

    @if (materials.length) {
<section class="app-card app-table-wrap mt-4">
      <table class="app-table">
        <thead><tr><th>Title</th><th>Class</th><th>Subject</th><th>Links</th><th>Files</th></tr></thead>
        <tbody>
          @for (material of materials; track material) {
<tr>
            <td>{{ material.title }}</td>
            <td>{{ materialClass(material.class_subject_id) }}</td>
            <td>{{ materialSubject(material.class_subject_id) }}</td>
            <td>
              @if (material.resource_url) {
<a [href]="material.resource_url" target="_blank" rel="noreferrer" class="btn-link">Open</a>
}
              @if (!material.resource_url) {
<span>-</span>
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
      <p class="page-state-title">No course materials yet</p>
      <p class="page-state-text">Publish links or study notes so students can access them from their portal</p>
    </section>
}
  `
})
export class TeacherMaterialsComponent implements OnInit {
  private readonly currentUserApi = inject(CurrentUserApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly materialsApi = inject(MaterialsApi);
  private readonly fb = inject(FormBuilder);

  teacherId = '';
  classSubjects: ClassSubjectRow[] = [];
  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  materials: MaterialRow[] = [];
  selectedFiles: File[] = [];
  error = '';
  success = '';
  loading = false;

  readonly form = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    title: ['', [Validators.required]],
    description: [''],
    resource_url: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      const me = await this.currentUserApi.me();
      this.teacherId = me.profile?.id || '';
      if (!this.teacherId) {
        this.error = 'Your teacher profile is not linked yet. Ask an administrator to finish your setup.';
        return;
      }

      const [classSubjects, classes, subjects, materials] = await Promise.all([
        this.classSubjectsApi.listByTeacher(this.teacherId),
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.materialsApi.listByTeacher(this.teacherId)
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

  async submit(): Promise<void> {
    if (this.form.invalid || !this.teacherId) return;

    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      const formData = new FormData();
      formData.append('class_subject_id', payload.class_subject_id as string);
      formData.append('title', payload.title as string);
      if (payload.description) formData.append('description', payload.description);
      if (payload.resource_url) formData.append('resource_url', payload.resource_url);
      this.selectedFiles.forEach((file) => formData.append('files', file));

      await this.materialsApi.create(formData);
      this.form.reset({ class_subject_id: '', title: '', description: '', resource_url: '' });
      this.selectedFiles = [];
      await this.load();
      this.success = 'Course material published.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to publish material';
    } finally {
      this.loading = false;
    }
  }

  onFilesSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFiles = Array.from(input.files || []);
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  subjectName(id: string): string {
    return this.subjects.find((row) => row.id === id)?.subject_name || id;
  }

  materialClass(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return row ? this.className(row.class_id) : '-';
  }

  materialSubject(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return row ? this.subjectName(row.subject_id) : '-';
  }
}
