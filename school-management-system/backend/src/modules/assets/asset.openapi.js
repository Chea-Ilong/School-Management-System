import { genericId, dateField, dateTimeField, ADMIN } from '../../shared/docs/schemaFields.js';

export const examples = {
  AssetAssignment: {
    id: 'abababab-abab-4bab-8bab-abababababab',
    asset_id: 'ffffffff-ffff-4fff-8fff-ffffffffffff',
    user_id: '99999999-9999-4999-8999-999999999999',
    assigned_date: '2026-03-31T10:00:00.000Z',
    status: 'active'
  },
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
  operations: {
    'GET /api/assets': {
      summary: 'List assets',
      notes: 'Newest first. Does not support filters or sorting.',
      roles: ADMIN,
      list: 'cursorOnly',
      returns: 'Asset'
    },
    'POST /api/assets': {
      summary: 'Create an asset',
      notes: 'A duplicate serial number is reported as a 400.',
      roles: ADMIN,
      body: 'AssetCreateRequest',
      returns: 'Asset'
    },
    'GET /api/assets/{id}': {
      summary: 'Get an asset',
      roles: ADMIN,
      returns: 'Asset'
    },
    'PUT /api/assets/{id}': {
      summary: 'Update an asset',
      notes: 'Send only the fields to change.',
      roles: ADMIN,
      body: 'AssetUpdateRequest',
      returns: 'Asset'
    },
    'DELETE /api/assets/{id}': {
      summary: 'Delete an asset',
      notes: 'Returns the deleted row. Also deletes its assignment history.',
      roles: ADMIN,
      returns: 'Asset'
    },
    'POST /api/assets/{id}/assign': {
      summary: 'Assign an asset to a user',
      notes: 'Closes the current assignment of the asset, if any, and sets its `status` to `assigned`.',
      roles: ADMIN,
      body: 'AssetAssignRequest',
      returns: 'AssetAssignment'
    },
    'POST /api/assets/{id}/return': {
      summary: 'Return an asset',
      notes: 'Closes the current assignment and makes the asset `available`. An asset marked lost, retired or in maintenance keeps that status.',
      roles: ADMIN,
      body: 'AssetReturnRequest',
      bodyOptional: true,
      status: 200,
      returns: 'Asset',
      conflict: 'The asset is not assigned to anyone'
    }
  },
  schemas: {
    AssetReturnRequest: {
      type: 'object',
      properties: {
        condition_on_return: { type: 'string' }
      }
    },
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
        assigned_date: { ...dateTimeField, description: 'Defaults to now.' },
        due_date: { ...dateTimeField, description: 'When it should come back.' }
      }
    }
  },
  requestExamples: {
    AssetReturnRequest: { condition_on_return: 'Small scratch on the lid.' },
    AssetCreateRequest: { name: 'Dell Latitude 5400', asset_type: 'laptop', serial_number: 'DL5400-7788' },
    AssetUpdateRequest: { status: 'maintenance', description: 'Battery replacement required.' },
    AssetAssignRequest: { user_id: '99999999-9999-4999-8999-999999999999', due_date: '2026-06-30T00:00:00.000Z' }
  }
};
