import { genericId, dateField, dateTimeField } from '../../shared/docs/schemaFields.js';

export const examples = {
  Asset: {
    id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    name: 'Chromebook 14',
    asset_type: 'laptop',
    status: 'available'
  }
};

export default {
  examples,
  tagDescriptions: {
    Assets: 'Inventory assets and asset assignment workflows.'
  },
  resourceSchemas: {
    assets: 'Asset'
  },
  requestSchemas: {
    'POST /api/assets': 'AssetCreateRequest',
    'PUT /api/assets/{id}': 'AssetUpdateRequest',
    'POST /api/assets/{id}/assign': 'AssetAssignRequest'
  },
  roleNotesByPrefix: {
    '/api/assets': 'Admin only.'
  },
  schemas: {
    Asset: {
      type: 'object',
      properties: {
        id: genericId,
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string', nullable: true },
        description: { type: 'string', nullable: true },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: { ...dateField, nullable: true },
        created_at: dateTimeField
      }
    },
    AssetAssignment: {
      type: 'object',
      properties: {
        id: genericId,
        asset_id: genericId,
        user_id: genericId,
        assigned_date: dateTimeField,
        due_date: { ...dateTimeField, nullable: true },
        return_date: { ...dateTimeField, nullable: true },
        status: { type: 'string', enum: ['active', 'returned', 'overdue'] },
        condition_on_checkout: { type: 'string', nullable: true },
        condition_on_return: { type: 'string', nullable: true },
        assigned_by: { ...genericId, nullable: true },
        created_at: dateTimeField
      }
    },
    AssetCreateRequest: {
      type: 'object',
      required: ['name', 'asset_type'],
      properties: {
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: dateField
      }
    },
    AssetUpdateRequest: {
      type: 'object',
      properties: {
        name: { type: 'string' },
        asset_type: { type: 'string', enum: ['laptop', 'book', 'equipment', 'other'] },
        serial_number: { type: 'string' },
        description: { type: 'string' },
        status: { type: 'string', enum: ['available', 'assigned', 'maintenance', 'lost', 'retired'] },
        purchase_date: dateField
      }
    },
    AssetAssignRequest: {
      type: 'object',
      required: ['user_id'],
      properties: {
        user_id: genericId,
        assignment_date: dateTimeField,
        return_date: dateTimeField
      }
    }
  },
  requestExamples: {
    AssetCreateRequest: { name: 'Dell Latitude 5400', asset_type: 'laptop', serial_number: 'DL5400-7788' },
    AssetUpdateRequest: { status: 'maintenance', description: 'Battery replacement required.' },
    AssetAssignRequest: { user_id: '99999999-9999-4999-8999-999999999999', assignment_date: '2026-03-31T10:00:00.000Z' }
  },
  responseExamples: {
    'POST /api/assets': examples.Asset,
    'POST /api/assets/{id}/assign': {
      id: 'abababab-abab-4bab-8bab-abababababab',
      asset_id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
      user_id: '99999999-9999-4999-8999-999999999999',
      status: 'active'
    }
  }
};
