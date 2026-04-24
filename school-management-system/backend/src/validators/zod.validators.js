import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
  }),
});

export const createInvoiceSchema = z.object({
  body: z.object({
    user_id: z.string().uuid('Invalid user ID'),
    title: z.string().min(1, 'Title is required'),
    amount: z.number().positive('Amount must be positive'),
    due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid due date format (expected YYYY-MM-DD)'),
    description: z.string().min(1, 'Description is required').optional(),
    status: z.enum(['pending', 'paid', 'cancelled', 'overdue']).optional(),
  }),
});

export const createLeaveRequestSchema = z.object({
  body: z.object({
    user_id: z.string().uuid('Invalid user ID').optional(),
    student_id: z.string().uuid('Invalid student ID').optional(),
    start_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid start date format (expected YYYY-MM-DD)'),
    end_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid end date format (expected YYYY-MM-DD)'),
    reason: z.string().min(5, 'Reason must be at least 5 characters'),
    doctor_note_url: z.string().url('Doctor note URL must be a valid URL').optional(),
    status: z.enum(['pending', 'approved', 'rejected']).optional(),
  }),
});
