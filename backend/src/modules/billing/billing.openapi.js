import { genericId, dateField, dateTimeField, ADMIN, EVERYONE } from '../../shared/docs/schemaFields.js';

const invoiceStatusEnum = ['pending', 'paid', 'cancelled', 'overdue'];
const paymentMethodEnum = ['card', 'bank_transfer', 'cash', 'stripe', 'paypal'];
const paymentStatusEnum = ['pending', 'completed', 'failed'];

const INVOICE_SORT = ['created_at', 'due_date', 'status', 'amount'];
const PAYMENT_SORT = ['payment_date', 'created_at', 'amount', 'status'];

const BILLING_SCOPE = 'Everyone but an admin is limited to their own invoices, and a parent also to those of linked children.';
const PAYMENT_NOTES =
  'The amount may not exceed the invoice total. A payment is `pending` until an admin settles it; one recorded by an admin is `completed` unless another status is sent.';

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

const invoiceUser = { full_name: 'Sam Lee', email: 'student@school.local' };

export default {
  examples: {
    ...examples,
    InvoiceWithUser: { ...examples.Invoice, users: invoiceUser },
    PaymentWithInvoice: { ...examples.Payment, invoices: examples.Invoice }
  },
  tagDescriptions: {
    Invoices: 'Amounts billed to a user.',
    Payments: 'Payments against an invoice.'
  },
  operations: {
    'GET /api/invoices': {
      summary: 'List invoices',
      notes: 'A `user_id` outside the allowed accounts answers 403.',
      roles: EVERYONE,
      scope: BILLING_SCOPE,
      list: 'cursor',
      sortBy: INVOICE_SORT,
      filters: ['user_id', 'status'],
      returns: 'Invoice'
    },
    'GET /api/invoices/{id}': {
      summary: 'Get an invoice',
      roles: EVERYONE,
      scope: BILLING_SCOPE,
      returns: 'Invoice'
    },
    'GET /api/invoices/admin': {
      summary: 'List every invoice with its user',
      roles: ADMIN,
      list: 'cursor',
      sortBy: INVOICE_SORT,
      returns: 'InvoiceWithUser'
    },
    'POST /api/invoices/admin': {
      summary: 'Create an invoice',
      roles: ADMIN,
      body: 'InvoiceCreateRequest',
      returns: 'Invoice'
    },
    'PUT /api/invoices/admin/{id}': {
      summary: 'Update an invoice',
      notes: 'Send only the fields to change. Not validated beyond the database constraints.',
      roles: ADMIN,
      body: 'InvoiceUpdateRequest',
      returns: 'Invoice'
    },
    'DELETE /api/invoices/admin/{id}': {
      summary: 'Delete an invoice',
      notes: 'Returns the deleted row. Also deletes its payments.',
      roles: ADMIN,
      returns: 'Invoice'
    },
    'GET /api/invoices/parent': {
      summary: "List your own and your children's invoices",
      roles: ['parent'],
      list: 'cursor',
      sortBy: INVOICE_SORT,
      returns: 'InvoiceWithUser'
    },
    'GET /api/payments': {
      summary: 'List payments',
      roles: EVERYONE,
      scope: BILLING_SCOPE,
      list: 'offset',
      sortBy: PAYMENT_SORT,
      filters: ['status'],
      returns: 'PaymentWithInvoice'
    },
    'POST /api/payments': {
      summary: 'Record a payment',
      notes: PAYMENT_NOTES,
      roles: EVERYONE,
      scope: BILLING_SCOPE,
      body: 'PaymentCreateRequest',
      returns: 'Payment',
      example: { ...examples.Payment, status: 'pending' }
    },
    'GET /api/payments/{id}': {
      summary: 'Get a payment',
      roles: EVERYONE,
      scope: BILLING_SCOPE,
      returns: 'Payment'
    },
    'GET /api/payments/admin': {
      summary: 'List every payment',
      roles: ADMIN,
      list: 'offset',
      sortBy: PAYMENT_SORT,
      returns: 'PaymentWithInvoice'
    },
    'POST /api/payments/admin': {
      summary: 'Record a payment as an admin',
      notes: PAYMENT_NOTES,
      roles: ADMIN,
      body: 'PaymentCreateRequest',
      returns: 'Payment'
    },
    'PUT /api/payments/admin/{id}': {
      summary: 'Update or settle a payment',
      notes:
        'Send only the fields to change. Setting `status` to `completed` marks the invoice as paid once completed payments cover it. Not validated beyond the database constraints.',
      roles: ADMIN,
      body: 'PaymentUpdateRequest',
      returns: 'Payment'
    },
    'DELETE /api/payments/admin/{id}': {
      summary: 'Delete a payment',
      notes: 'Returns the deleted row. The invoice goes back to `pending` if it is no longer covered.',
      roles: ADMIN,
      returns: 'Payment'
    },
    'GET /api/payments/parent': {
      summary: "List payments on your own and your children's invoices",
      roles: ['parent'],
      list: 'offset',
      sortBy: PAYMENT_SORT,
      returns: 'PaymentWithInvoice'
    }
  },
  schemas: {
    InvoiceWithUser: {
      allOf: [
        { $ref: '#/components/schemas/Invoice' },
        {
          type: 'object',
          properties: {
            users: {
              type: 'object',
              description: 'The billed user.',
              properties: { full_name: { type: 'string' }, email: { type: 'string', format: 'email' } }
            }
          }
        }
      ]
    },
    PaymentWithInvoice: {
      allOf: [
        { $ref: '#/components/schemas/Payment' },
        { type: 'object', properties: { invoices: { $ref: '#/components/schemas/Invoice' } } }
      ]
    },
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
      required: ['invoice_id', 'amount'],
      properties: {
        invoice_id: genericId,
        amount: { type: 'number', minimum: 0.01 },
        payment_method: { type: 'string', enum: paymentMethodEnum },
        status: { type: 'string', enum: paymentStatusEnum, description: 'Ignored unless the caller is an admin.' },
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
  }
};
