import { createCrudModel } from './_base.model.js';

export const conversationModel = createCrudModel('conversations');
export const directMessageModel = createCrudModel('direct_messages');
export const invoiceModel = createCrudModel('invoices');
export const leaveRequestModel = createCrudModel('leave_requests');
export const notificationModel = createCrudModel('notifications');
export const paymentModel = createCrudModel('payments');
export const subjectModel = createCrudModel('subjects');
export const userModel = createCrudModel('users');
