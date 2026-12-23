import { Component, OnInit, inject } from '@angular/core';

import { FormsModule } from '@angular/forms';
import { MaterialsApi } from '../../materials/data/materials.api';
import { ChildMaterial } from '../../materials/data/materials.types';
import { ParentsApi } from '../../parents/data/parents.api';
import { ParentLinkedStudentRow } from '../../parents/data/parents.types';

@Component({
  selector: 'app-child-materials',
  standalone: true,
  imports: [FormsModule],
  template: `
    <h2 class="page-title">Child Materials</h2>
    <p class="page-subtitle mb-4">View course materials and resources.</p>

    <div class="mb-6 bg-brand-surface p-4 rounded border flex items-center gap-4">
      <label class="font-bold text-gray-700">Student:</label>
      <select class="app-input flex-1 max-w-xs" [(ngModel)]="selectedStudentId" (change)="loadData()">
        <option value="" disabled>-- Select a Child --</option>
        @for (s of students; track s) {
<option [value]="s.id">{{ s.users?.full_name || 'Student' }}</option>
}
      </select>
    </div>

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading...</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4 md:grid-cols-2">
      @for (item of records; track item) {
<div class="app-card flex flex-col justify-between">
        <div>
           <div class="flex justify-between items-start mb-2">
             <h3 class="font-bold text-lg leading-tight">{{ item.title }}</h3>
           </div>
           <p class="text-sm text-gray-600 mb-4 line-clamp-2">{{ item.description || 'No description' }}</p>
        </div>
        <div class="pt-3 border-t text-sm flex gap-2 overflow-x-auto">
          @if (item.resource_url) {
<a [href]="item.resource_url" target="_blank" class="app-btn app-btn-secondary text-xs py-1 px-2">External Link</a>
}
          @for (f of item.files; track f) {
<a [href]="f.storage_path" target="_blank" class="app-btn app-btn-secondary text-xs py-1 px-2">{{ f.original_name }}</a>
}
          @if (!item.resource_url && (!item.files || !item.files.length)) {
<span class="text-gray-400">No attachments</span>
}
        </div>
      </div>
}
    </section>
}

    @if (!loading && selectedStudentId && !records.length) {
<section class="app-card page-state">
      <p class="page-state-title">No materials found</p>
    </section>
}
  `
})
export class ChildMaterialsComponent implements OnInit {
  private readonly parentsApi = inject(ParentsApi);
  private readonly materialsApi = inject(MaterialsApi);
  students: ParentLinkedStudentRow[] = [];
  selectedStudentId = '';
  records: ChildMaterial[] = [];
  loading = false;
  error = '';

  async ngOnInit(): Promise<void> {
    try {
      this.students = await this.parentsApi.listMyChildren();
      if (this.students.length > 0) {
        this.selectedStudentId = this.students[0].id;
        await this.loadData();
      }
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load students';
    }
  }

  async loadData() {
    if (!this.selectedStudentId) return;
    try {
      this.loading = true;
      this.error = '';
      this.records = await this.materialsApi.listForChild(this.selectedStudentId);
    } catch (e: unknown) {
      this.error = e instanceof Error ? e.message : 'Failed to load materials';
    } finally {
      this.loading = false;
    }
  }
}
