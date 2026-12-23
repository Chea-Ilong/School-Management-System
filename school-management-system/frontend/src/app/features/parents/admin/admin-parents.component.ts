import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ParentsApi } from '../data/parents.api';
import { ParentLinkedStudentRow, ParentRow } from '../data/parents.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentRow } from '../../students/data/students.types';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';

@Component({
  selector: 'app-admin-parents',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="page-title">Manage parents / guardians</h2>
    <p class="page-subtitle">Create parent profiles by linking existing users with the parent role, then link them to students</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }

    <div class="page-toolbar">
      <p class="page-toolbar-meta">{{ parents.length }} parent profiles configured</p>
      <p class="page-toolbar-meta">{{ parentUsers.length }} eligible parent users available to link</p>
    </div>

    @if (loading && !parents.length) {
      <section class="app-card page-state">
        <p class="page-state-title">Loading parent profiles</p>
        <p class="page-state-text">Checking linked parents and available user accounts</p>
      </section>
    }

    <form [formGroup]="form" (ngSubmit)="addParent()" class="app-card mt-4 grid gap-4 md:grid-cols-4">
      <label class="field md:col-span-2">
        <span>User account</span>
        <select formControlName="user_id" class="app-input">
          <option value="">Choose a user account</option>
          @for (u of parentUsers; track u.id) {
            <option [value]="u.id">{{ u.full_name }} ({{ u.email }})</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Phone (optional)</span>
        <input formControlName="phone" class="app-input" />
      </label>
      <button class="btn-primary" [disabled]="form.invalid || loading">Add parent</button>
    </form>

    @if (parents.length) {
      <section class="app-card mt-4">
        @for (parent of parents; track parent.id) {
          <div class="border-b py-4 first:pt-0 last:border-0 last:pb-0">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="section-title">{{ userLabel(parent.user_id) }}</h3>
                <p class="text-mute">{{ parent.phone || 'No phone' }} · {{ parent.address || 'No address' }}</p>
              </div>
            </div>

            <div class="app-well mt-3">
              <h4 class="mb-1 font-medium text-soft">Linked students</h4>
              <ul>
                @for (s of getParentLinkedStudentsFiltered(parent.id); track s.id) {
                  <li class="flex items-center justify-between py-1">
                    <span class="font-medium">{{ studentLabel(s.id) }} ({{ s.student_code }})</span>
                    <button class="btn-link-danger" (click)="unlinkStudent(parent.id, s.id)">Unlink</button>
                  </li>
                }
                @if (!getParentLinkedStudentsFiltered(parent.id).length) {
                  <li class="py-1 text-mute">No students linked yet</li>
                }
              </ul>

              <div class="mt-3 flex flex-wrap gap-2">
                <select #studentSelect class="app-input max-w-xs" aria-label="Student to link">
                  <option value="">Choose a student</option>
                  @for (student of students; track student.id) {
                    <option [value]="student.id">{{ student.student_code }} - {{ userLabel(student.user_id) }}</option>
                  }
                </select>
                <button class="btn-secondary" (click)="linkStudent(parent.id, studentSelect.value); studentSelect.value = ''">Link</button>
              </div>
            </div>
          </div>
        }
      </section>
    }

    @if (!loading && !error && !parents.length) {
      <section class="app-card page-state">
        <p class="page-state-title">No parent profiles yet</p>
        <p class="page-state-text">Link a user with the parent role to create the first parent profile</p>
      </section>
    }
  `
})
export class AdminParentsComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly usersApi = inject(UsersApi);
  private readonly studentsApi = inject(StudentsApi);
  private readonly fb = inject(FormBuilder);

  loading = true;
  error = '';
  success = '';
  parents: ParentRow[] = [];
  users: UserRow[] = [];
  students: StudentRow[] = [];

  // Mapping of parentId -> array of linked students
  linkedStudentsMap: Record<string, ParentLinkedStudentRow[]> = {};

  readonly form = this.fb.group({
    user_id: ['', [Validators.required]],
    phone: ['']
  });

  get parentUsers(): UserRow[] {
    return this.users.filter((x) => x.role === 'parent');
  }

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const [parents, users, students] = await Promise.all([
        this.parentsApi.list(),
        this.usersApi.list(),
        this.studentsApi.list()
      ]);
      this.parents = parents;
      this.users = users;
      this.students = students;

      // Load children for each parent
      const links = await Promise.all(
        parents.map((p: ParentRow) => this.parentsApi.listLinkedStudents(p.id))
      );

      parents.forEach((p: ParentRow, idx: number) => {
        this.linkedStudentsMap[p.id] = links[idx];
      });

    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load parents';
    } finally {
      this.loading = false;
    }
  }

  async addParent(): Promise<void> {
    if (this.form.invalid) return;
    try {
      this.loading = true;
      this.error = '';
      this.success = '';
      const payload = this.form.getRawValue();
      await this.parentsApi.create({
        user_id: payload.user_id as string,
        phone: payload.phone || undefined
      });
      this.form.reset({ user_id: '', phone: '' });
      await this.load();
      this.success = 'Parent profile created.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create parent';
    } finally {
      this.loading = false;
    }
  }

  async linkStudent(parentId: string, studentId: string): Promise<void> {
    if (!studentId) return;
    try {
      this.error = '';
      this.success = '';
      await this.parentsApi.linkStudent(parentId, studentId);
      await this.load();
      this.success = 'Assigned child to parent successfully.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to link student';
    }
  }

  async unlinkStudent(parentId: string, studentId: string): Promise<void> {
    try {
      this.error = '';
      this.success = '';
      await this.parentsApi.unlinkStudent(parentId, studentId);
      await this.load();
      this.success = 'Unlinked child from parent.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to unlink student';
    }
  }

  userLabel(userId: string): string {
    const user = this.users.find((x) => x.id === userId);
    return user ? `${user.full_name} (${user.email})` : userId;
  }

  studentLabel(studentId: string): string {
    const student = this.students.find(s => s.id === studentId);
    if (!student) return studentId;
    return this.userLabel(student.user_id);
  }

  getParentLinkedStudentsFiltered(parentId: string): ParentLinkedStudentRow[] {
    return this.linkedStudentsMap[parentId] || [];
  }
}
