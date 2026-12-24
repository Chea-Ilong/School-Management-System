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
    <h2 class="page-title">Child materials</h2>
    <p class="page-subtitle">View course materials and resources</p>

    <app-child-picker [students]="students" [selectedId]="selectedStudentId" (selectedIdChange)="selectStudent($event)" />

    @if (error) {
<p class="page-error">{{ error }}</p>
}

    @if (loading) {
<section class="app-card page-state">
      <p class="page-state-text">Loading</p>
    </section>
}

    @if (!loading && records.length) {
<section class="grid gap-4 md:grid-cols-2">
      @for (item of records; track item) {
<div class="app-card flex flex-col justify-between">
        <div>
           <div class="flex justify-between items-start mb-2">
             <h3 class="section-title">{{ item.title }}</h3>
           </div>
           <p class="line-clamp-2 text-soft">{{ item.description || 'No description' }}</p>
        </div>
        <div class="mt-4 border-t pt-3 flex flex-wrap gap-x-4">
          @if (item.resource_url) {
<a [href]="item.resource_url" target="_blank" rel="noreferrer" class="btn-link">Open link</a>
}
          @for (f of item.files; track f) {
@if (f.signed_url) {
<a [href]="f.signed_url" target="_blank" rel="noreferrer" class="btn-link">{{ f.original_name }}</a>
} @else {
<span class="py-1 text-mute">{{ f.original_name }} (unavailable)</span>
}
}
          @if (!item.resource_url && (!item.files || !item.files.length)) {
<span class="text-mute">No attachments</span>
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
