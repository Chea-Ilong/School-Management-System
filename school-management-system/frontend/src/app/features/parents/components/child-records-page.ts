import { Directive, OnInit, inject } from '@angular/core';
import { ParentsApi } from '../data/parents.api';
import { ParentLinkedStudentRow } from '../data/parents.types';

// Base for the parent pages that list one kind of record for the selected child.
// Opens on the first linked child and reloads whenever another one is picked.
@Directive()
export abstract class ChildRecordsPage<T> implements OnInit {
  private readonly parentsApi = inject(ParentsApi);

  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: T[] = [];
  loading = false;
  error = '';

  protected abstract readonly loadErrorMessage: string;
  protected abstract fetchRecords(studentId: string): Promise<T[]>;

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.parentsApi.listMyChildren();
      if (this.students.length > 0) {
        await this.selectStudent(this.students[0].id);
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load students';
    }
  }

  async selectStudent(studentId: string): Promise<void> {
    this.selectedStudentId = studentId;
    if (!studentId) return;
    try {
      this.loading = true;
      this.error = '';
      this.records = await this.fetchRecords(studentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : this.loadErrorMessage;
    } finally {
      this.loading = false;
    }
  }
}
