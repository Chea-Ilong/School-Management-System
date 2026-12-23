export interface UploadedFileRow {
  id: string;
  entity_type: 'material' | 'submission';
  entity_id: string;
  original_name: string;
  mime_type: string | null;
  file_size: number | null;
  signed_url: string | null;
}
