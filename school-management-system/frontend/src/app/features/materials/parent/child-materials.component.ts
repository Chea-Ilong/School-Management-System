import { Component, inject } from '@angular/core';

import { MaterialsApi } from '../data/materials.api';
import { ChildMaterial } from '../data/materials.types';
import { ChildPickerComponent } from '../../parents/components/child-picker.component';
import { ChildRecordsPage } from '../../parents/components/child-records-page';

@Component({
  selector: 'app-child-materials',
  standalone: true,
  imports: [ChildPickerComponent],
  template: `
    <h2 class="page-title">Child Materials</h2>
    <p class="page-subtitle mb-4">View course materials and resources.</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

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
export class ChildMaterialsComponent extends ChildRecordsPage<ChildMaterial> {
  private readonly materialsApi = inject(MaterialsApi);
  protected readonly loadErrorMessage = 'Failed to load materials';

  protected fetchRecords(studentId: string): Promise<ChildMaterial[]> {
    return this.materialsApi.listForChild(studentId);
  }
}
