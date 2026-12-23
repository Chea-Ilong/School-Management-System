import { Component, OnInit, inject } from '@angular/core';

import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow, ParentRow } from '../../parents/data/parents.types';
import { StudentsApi } from '../../students/data/students.api';
import { StudentRow } from '../../students/data/students.types';
import { UsersApi } from '../../users/data/users.api';
import { UserRow } from '../../users/data/users.types';

@Component({
  selector: 'app-admin-parents',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h2 class="page-title">Manage Parents / Guardians</h2>
    <p class="page-subtitle">Create parent profiles by linking existing users with the parent role, then link them to students.</p>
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
        <p class="page-state-text">Checking linked parents and available user accounts.</p>
      </section>
    }

    <form [formGroup]="form" (ngSubmit)="addParent()" class="app-card mt-4 grid gap-3 md:grid-cols-4">
      <select formControlName="user_id" class="app-input md:col-span-2">
        <option value="">Select user</option>
        @for (u of parentUsers; track u.id) {
          <option [value]="u.id">{{ u.full_name }} ({{ u.email }})</option>
        }
      </select>
      <input formControlName="phone" placeholder="Phone (optional)" class="app-input" />
      <button class="btn-primary" [disabled]="form.invalid || loading">Add Parent</button>
    </form>

    @if (parents.length) {
      <section class="app-card mt-4">
        @for (parent of parents; track parent.id) {
          <div class="border-b last:border-0 py-4">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="font-bold text-lg">{{ userLabel(parent.user_id) }}</h3>
                <p class="text-sm text-gray-500">Contact: {{ parent.phone || 'N/A' }} | Addr: {{ parent.address || 'N/A' }}</p>
              </div>
            </div>

            <div class="mt-3 bg-brand-surface rounded p-3">
              <h4 class="text-sm font-semibold mb-2">Linked Students</h4>
              <ul class="text-sm">
                @for (s of getParentLinkedStudentsFiltered(parent.id); track s.id) {
                  <li class="flex justify-between py-1 border-b last:border-0">
                    <span class="font-medium">{{ studentLabel(s.id) }} ({{ s.student_code }})</span>
                    <button class="btn-link-danger text-xs" (click)="unlinkStudent(parent.id, s.id)">Unlink</button>
                  </li>
                }
                @if (!getParentLinkedStudentsFiltered(parent.id).length) {
                  <li class="text-gray-500 italic py-1">No students linked yet</li>
                }
              </ul>

              <div class="flex gap-2 mt-2">
                <select #studentSelect class="app-input bg-white text-sm py-1" style="max-width: 250px">
                  <option value="">-- Connect a Student --</option>
                  @for (student of students; track student.id) {
                    <option [value]="student.id">{{ student.student_code }} - {{ userLabel(student.user_id) }}</option>
                  }
                </select>
                <button class="btn-secondary text-sm py-1" (click)="linkStudent(parent.id, studentSelect.value); studentSelect.value = ''">Link</button>
              </div>
            </div>
          </div>
        }
      </section>
    }

    @if (!loading && !error && !parents.length) {
      <section class="app-card page-state">
        <p class="page-state-title">No parent profiles yet</p>
        <p class="page-state-text">Link a user with the parent role to create the first parent profile.</p>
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
