export interface Asset {
  id: string;
  name: string;
  asset_type: string;
  status: string;
  serial_number?: string;
  description?: string;
  purchase_date?: string;
  created_at: string;
}

export interface AssignAssetPayload {
  user_id: string;
  assignment_date?: string;
  return_date?: string;
}
