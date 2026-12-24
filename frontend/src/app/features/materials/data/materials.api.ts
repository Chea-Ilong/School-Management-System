import { Injectable } from '@angular/core';
import { TTL_SHORT } from '../../../core/services/api-response';
import { FeatureApi } from '../../../core/services/feature-api';
import { ChildMaterial, MaterialRow, StudentMaterialRow } from './materials.types';

@Injectable({ providedIn: 'root' })
export class MaterialsApi extends FeatureApi {
  listByTeacher(teacherId: string): Promise<MaterialRow[]> {
    return this.get(`/materials?created_by=${teacherId}`, TTL_SHORT);
  }

  listForCurrentStudent(): Promise<StudentMaterialRow[]> {
    return this.get('/materials', TTL_SHORT);
  }

  listForChild(studentId: string): Promise<ChildMaterial[]> {
    return this.get(`/parents/students/${studentId}/materials`);
  }

  create(payload: FormData | Partial<MaterialRow>): Promise<MaterialRow> {
    return this.post('/materials', payload);
  }
}
