import { UploadedFileRow } from '../../../core/models/uploaded-file.model';

export interface MaterialRow {
  id: string;
  class_subject_id: string;
  title: string;
  description: string | null;
  resource_url: string | null;
  created_by: string | null;
  files?: UploadedFileRow[];
}

export type StudentMaterialRow = Omit<MaterialRow, 'created_by'>;

export type ChildMaterialFile = Pick<UploadedFileRow, 'original_name' | 'signed_url'>;

export interface ChildMaterial {
  id: string;
  title: string;
  description?: string;
  resource_url?: string;
  files?: ChildMaterialFile[];
}
