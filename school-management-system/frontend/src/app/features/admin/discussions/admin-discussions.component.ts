
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ClassSubjectsApi } from '../../class-subjects/data/class-subjects.api';
import { ClassSubjectRow } from '../../class-subjects/data/class-subjects.types';
import { ClassesApi } from '../../classes/data/classes.api';
import { ClassRow } from '../../classes/data/classes.types';
import { DiscussionsApi } from '../../discussions/data/discussions.api';
import { DiscussionThreadRow } from '../../discussions/data/discussions.types';
import { SubjectsApi } from '../../subjects/data/subjects.api';
import { SubjectRow } from '../../subjects/data/subjects.types';

@Component({
  selector: 'app-admin-discussions',
  standalone: true,
  imports: [ReactiveFormsModule, FormsModule],
  template: `
    <h2 class="page-title">Discussions</h2>
    <p class="page-subtitle">Monitor class forums, step into threads, and lock discussions when needed.</p>
    @if (error) {
      <p class="page-error">{{ error }}</p>
    }
    @if (success) {
      <p class="page-success">{{ success }}</p>
    }

    <form [formGroup]="form" (ngSubmit)="createThread()" class="app-card mt-4 grid gap-3 md:grid-cols-3">
      <select formControlName="class_subject_id" class="app-input">
        <option value="">Class subject</option>
        @for (row of classSubjects; track row.id) {
          <option [value]="row.id">{{ className(row.class_id) }} - {{ subjectName(row.subject_id) }}</option>
        }
      </select>
      <input formControlName="title" class="app-input" placeholder="Thread title" />
      <input formControlName="body" class="app-input" placeholder="Opening note" />
      <div class="md:col-span-3 flex justify-end">
        <button class="btn-primary" [disabled]="form.invalid || loading">Create Thread</button>
      </div>
    </form>

    <div class="mt-4 grid gap-4 lg:grid-cols-[1.1fr,1.4fr]">
      <section class="app-card">
        <h3 class="font-semibold">Threads</h3>
        <div class="mt-4 grid gap-3">
          @for (thread of threads; track thread.id) {
          <button type="button" class="rounded-3xl border border-black/10 p-4 text-left" (click)="openThread(thread.id)">
            <div class="flex items-center justify-between gap-3">
              <span class="font-medium">{{ thread.title }}</span>
              <span class="page-toolbar-meta">{{ thread.locked ? 'Locked' : 'Open' }}</span>
            </div>
            <p class="page-toolbar-meta mt-1">{{ threadClassSubject(thread.class_subject_id) }}</p>
          </button>
          }
        </div>
      </section>

      @if (selectedThread) {
      <section class="app-card">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h3 class="font-semibold">{{ selectedThread.title }}</h3>
            <p class="page-toolbar-meta mt-1">{{ selectedThread.body || 'No opening note' }}</p>
          </div>
          <button type="button" class="btn-secondary" (click)="toggleLock()">{{ selectedThread.locked ? 'Unlock' : 'Lock' }}</button>
        </div>

        <div class="mt-4 grid gap-3">
          @for (message of selectedThread.messages || []; track message.id) {
          <article class="rounded-2xl bg-black/5 px-4 py-3">
            <div class="font-medium capitalize">{{ message.created_by_role }}</div>
            <div class="page-toolbar-meta">{{ message.created_at }}</div>
            <p class="mt-2">{{ message.message }}</p>
          </article>
          }
        </div>

        <div class="mt-4 flex gap-3">
          <input [(ngModel)]="replyMessage" [ngModelOptions]="{ standalone: true }" class="app-input" placeholder="Reply to thread" />
          <button type="button" class="btn-primary" (click)="reply()" [disabled]="!replyMessage.trim()">Reply</button>
        </div>
      </section>
      }
    </div>
  `
})
export class AdminDiscussionsComponent implements OnInit {
  private readonly classesApi = inject(ClassesApi);
  private readonly subjectsApi = inject(SubjectsApi);
  private readonly classSubjectsApi = inject(ClassSubjectsApi);
  private readonly discussionsApi = inject(DiscussionsApi);
  private readonly fb = inject(FormBuilder);

  classes: ClassRow[] = [];
  subjects: SubjectRow[] = [];
  classSubjects: ClassSubjectRow[] = [];
  threads: DiscussionThreadRow[] = [];
  selectedThread: DiscussionThreadRow | null = null;
  replyMessage = '';
  loading = false;
  error = '';
  success = '';

  readonly form = this.fb.group({
    class_subject_id: ['', [Validators.required]],
    title: ['', [Validators.required]],
    body: ['']
  });

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    try {
      this.loading = true;
      const [classes, subjects, classSubjects, threads] = await Promise.all([
        this.classesApi.list(),
        this.subjectsApi.list(),
        this.classSubjectsApi.list(),
        this.discussionsApi.list()
      ]);
      this.classes = classes;
      this.subjects = subjects;
      this.classSubjects = classSubjects;
      this.threads = threads;
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to load discussions';
    } finally {
      this.loading = false;
    }
  }

  async createThread(): Promise<void> {
    if (this.form.invalid) {
      return;
    }

    try {
      this.loading = true;
      const payload = this.form.getRawValue();
      await this.discussionsApi.createThread({
        class_subject_id: payload.class_subject_id as string,
        title: payload.title as string,
        body: (payload.body || null) as string | null
      });
      this.form.reset({ class_subject_id: '', title: '', body: '' });
      await this.load();
      this.success = 'Discussion thread created.';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to create thread';
    } finally {
      this.loading = false;
    }
  }

  async openThread(id: string): Promise<void> {
    try {
      this.selectedThread = await this.discussionsApi.getThread(id);
      this.replyMessage = '';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to open thread';
    }
  }

  async reply(): Promise<void> {
    if (!this.selectedThread || !this.replyMessage.trim()) {
      return;
    }

    try {
      await this.discussionsApi.createMessage(this.selectedThread.id, this.replyMessage.trim());
      await this.openThread(this.selectedThread.id);
      await this.load();
      this.replyMessage = '';
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to reply';
    }
  }

  async toggleLock(): Promise<void> {
    if (!this.selectedThread) {
      return;
    }

    try {
      await this.discussionsApi.setLocked(this.selectedThread.id, !this.selectedThread.locked);
      await this.openThread(this.selectedThread.id);
      await this.load();
    } catch (error) {
      this.error = error instanceof Error ? error.message : 'Failed to update thread';
    }
  }

  className(id: string): string {
    return this.classes.find((row) => row.id === id)?.class_name || id;
  }

  subjectName(id: string): string {
    return this.subjects.find((row) => row.id === id)?.subject_name || id;
  }

  threadClassSubject(classSubjectId: string): string {
    const row = this.classSubjects.find((item) => item.id === classSubjectId);
    return row ? `${this.className(row.class_id)} - ${this.subjectName(row.subject_id)}` : classSubjectId;
  }
}
