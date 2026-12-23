import { genericId, dateField, dateTimeField } from '../../shared/docs/schemaFields.js';

const invoiceStatusEnum = ['pending', 'paid', 'cancelled', 'overdue'];
const paymentMethodEnum = ['card', 'bank_transfer', 'cash', 'stripe', 'paypal'];
const paymentStatusEnum = ['pending', 'completed', 'failed'];

export const examples = {
  Invoice: {
    id: '88888888-8888-4888-8888-888888888888',
    user_id: '99999999-9999-4999-8999-999999999999',
    title: 'Term 1 Tuition',
    amount: 1200,
    status: 'pending',
    due_date: '2026-04-30'
  },
  Payment: {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    invoice_id: '88888888-8888-4888-8888-888888888888',
    amount: 1200,
    payment_method: 'card',
    status: 'completed'
  }
};

export default {
  examples,
  tagDescriptions: {
    Invoices: 'Admin and parent invoice workflows.',
    Payments: 'Admin and parent payment workflows.'
  },
  resourceSchemas: {
    invoices: 'Invoice',
    payments: 'Payment'
  },
  requestSchemas: {
    'POST /api/invoices/admin': 'InvoiceCreateRequest',
    'PUT /api/invoices/admin/{id}': 'InvoiceUpdateRequest',
    'POST /api/payments': 'PaymentCreateRequest',
    'POST /api/payments/admin': 'PaymentCreateRequest',
    'PUT /api/payments/admin/{id}': 'PaymentUpdateRequest'
  },
  roleNotesByOperation: {
    'GET /api/invoices': 'Admin, parent, student and teacher roles. Non-admins only ever see invoices billed to their own account; a parent also sees their linked children.',
    'GET /api/invoices/{id}': 'Admin, parent, student and teacher roles, restricted to invoices in the caller\'s own billing scope.',
    'GET /api/payments': 'Admin, parent, student and teacher roles, restricted to payments against invoices in the caller\'s own billing scope.',
    'GET /api/payments/{id}': 'Admin, parent, student and teacher roles, restricted to the caller\'s own billing scope.',
    'POST /api/payments': 'Admin, parent, student and teacher roles. The invoice must belong to the caller, the amount may not exceed the invoice total, and any non-admin payment is recorded as pending.'
  },
  roleNotesByPrefix: {
    '/api/invoices/admin': 'Admin only.',
    '/api/invoices/parent': 'Parent only.',
    '/api/payments/admin': 'Admin only.',
    '/api/payments/parent': 'Parent only.'
  },
  schemas: {
    Invoice: {
      type: 'object',
      properties: {
        id: genericId,
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string', nullable: true },
        amount: { type: 'number', format: 'float' },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField,
        created_at: dateTimeField
      }
    },
    Payment: {
      type: 'object',
      properties: {
        id: genericId,
        invoice_id: genericId,
        amount: { type: 'number', format: 'float' },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: { type: 'string', enum: paymentStatusEnum },
        transaction_id: { type: 'string', nullable: true },
        created_at: dateTimeField
      }
    },
    InvoiceCreateRequest: {
      type: 'object',
      required: ['user_id', 'title', 'amount', 'due_date'],
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', minimum: 0.01 },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField
      }
    },
    InvoiceUpdateRequest: {
      type: 'object',
      properties: {
        user_id: genericId,
        title: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', minimum: 0.01 },
        status: { type: 'string', enum: invoiceStatusEnum },
        due_date: dateField
      }
    },
    PaymentCreateRequest: {
      type: 'object',
      required: ['invoice_id', 'amount', 'payment_method'],
      description:
        'The invoice must belong to the caller (a parent covers their linked children), and amount must not exceed the invoice total. Settling an invoice updates its status to paid.',
      properties: {
        invoice_id: genericId,
        amount: { type: 'number', minimum: 0.01 },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: {
          type: 'string',
          enum: paymentStatusEnum,
          description:
            'Admin only. A payment submitted by any other role is always recorded as pending; an admin (or a payment gateway) settles it.'
        },
        transaction_id: { type: 'string' }
      }
    },
    PaymentUpdateRequest: {
      type: 'object',
      properties: {
        invoice_id: genericId,
        amount: { type: 'number', minimum: 0.01 },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        payment_date: dateTimeField,
        status: { type: 'string', enum: paymentStatusEnum },
        transaction_id: { type: 'string' }
      }
    }
  },
  requestExamples: {
    InvoiceCreateRequest: { user_id: '99999999-9999-4999-8999-999999999999', title: 'Term 2 Tuition', amount: 1300, due_date: '2026-05-30' },
    InvoiceUpdateRequest: { status: 'paid' },
    PaymentCreateRequest: { invoice_id: '88888888-8888-4888-8888-888888888888', amount: 1300, payment_method: 'card', transaction_id: 'txn_12345' },
    PaymentUpdateRequest: { status: 'completed', transaction_id: 'txn_12345' }
  },
  responseExamples: {
    'POST /api/payments/admin': examples.Payment,
    'POST /api/invoices/admin': examples.Invoice
  }
};
