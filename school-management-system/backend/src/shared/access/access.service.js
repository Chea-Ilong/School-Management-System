import { assignmentModel } from '../../modules/assignments/assignment.model.js';
import { classSubjectModel } from '../../modules/class-subjects/classSubject.model.js';
import { enrollmentModel } from '../../modules/enrollments/enrollment.model.js';
import { studentModel } from '../../modules/students/student.model.js';
import { teacherModel } from '../../modules/teachers/teacher.model.js';
import { parentModel } from '../../modules/parents/parent.model.js';
import { studentParentModel } from '../../modules/parents/studentParent.model.js';
import { directMessageModel } from '../../modules/messaging/directMessage.model.js';
import { invoiceModel } from '../../modules/billing/invoice.model.js';
import { leaveRequestModel } from '../../modules/leave-requests/leaveRequest.model.js';
import { notificationModel } from '../../modules/notifications/notification.model.js';
import { paymentModel } from '../../modules/billing/payment.model.js';
import { supabaseAdmin } from '../config/supabaseClient.js';
import { createHttpError } from '../utils/httpError.js';

const unique = (values) => [...new Set(values.filter(Boolean))];

export const accessService = {
  async getStudentProfile(appUser) {
    const profile = await studentModel.getByUserId(appUser.id);
    if (!profile) {
      throw createHttpError(404, 'Student profile not found');
    }
    return profile;
  },

  async getTeacherProfile(appUser) {
    const profile = await teacherModel.getByUserId(appUser.id);
    if (!profile) {
      throw createHttpError(404, 'Teacher profile not found');
    }
    return profile;
  },

  async getParentProfile(appUser) {
    const profile = await parentModel.getByUserId(appUser.id);
    if (!profile) {
      throw createHttpError(404, 'Parent profile not found');
    }
    return profile;
  },

  async getTeacherClassSubjects(teacherId) {
    return classSubjectModel.getByTeacherId(teacherId);
  },

  async getTeacherClassIds(teacherId) {
    const rows = await this.getTeacherClassSubjects(teacherId);
    return unique(rows.map((row) => row.class_id));
  },

  async getStudentClassIds(studentId) {
    const rows = await enrollmentModel.getByStudentId(studentId);
    return unique(rows.map((row) => row.class_id));
  },

  async ensureStudentOwnsRecord(appUser, studentId) {
    const student = await this.getStudentProfile(appUser);
    if (student.id !== studentId) {
      throw createHttpError(403, 'Students can only access their own records');
    }
    return student;
  },

  async ensureTeacherHasClassAccess(teacherId, classId) {
    const classIds = await this.getTeacherClassIds(teacherId);
    if (!classIds.includes(classId)) {
      throw createHttpError(403, 'Teachers can only access their assigned classes');
    }
  },

  async ensureTeacherHasClassSubjectAccess(teacherId, classSubjectId) {
    const classSubjects = await this.getTeacherClassSubjects(teacherId);
    const match = classSubjects.find((row) => row.id === classSubjectId);

    if (!match) {
      throw createHttpError(403, 'Teachers can only access their assigned class subjects');
    }

    return match;
  },

  async ensureStudentHasClassSubjectAccess(studentId, classSubjectId) {
    const classSubject = await classSubjectModel.getById(classSubjectId);
    await this.ensureStudentBelongsToClass(studentId, classSubject.class_id);
    return classSubject;
  },

  async ensureAppUserCanAccessClassSubject(appUser, classSubjectId) {
    if (appUser.role === 'admin') {
      return classSubjectModel.getById(classSubjectId);
    }

    if (appUser.role === 'teacher') {
      const teacher = await this.getTeacherProfile(appUser);
      return this.ensureTeacherHasClassSubjectAccess(teacher.id, classSubjectId);
    }

    const student = await this.getStudentProfile(appUser);
    return this.ensureStudentHasClassSubjectAccess(student.id, classSubjectId);
  },

  async ensureTeacherHasStudentAccess(teacherId, studentId) {
    const classIds = await this.getTeacherClassIds(teacherId);
    if (!classIds.length) {
      throw createHttpError(403, 'Teachers do not have any assigned classes');
    }

    const enrollments = await enrollmentModel.getByClassIds(classIds);
    const canAccess = enrollments.some((row) => row.student_id === studentId);

    if (!canAccess) {
      throw createHttpError(403, 'Teachers can only access students in their assigned classes');
    }
  },

  async ensureAppUserCanAccessStudent(appUser, studentId) {
    if (appUser.role === 'admin') {
      return studentModel.getById(studentId);
    }

    if (appUser.role === 'teacher') {
      const teacher = await this.getTeacherProfile(appUser);
      await this.ensureTeacherHasStudentAccess(teacher.id, studentId);
      return studentModel.getById(studentId);
    }

    if (appUser.role === 'parent') {
      const parent = await this.getParentProfile(appUser);
      await this.ensureParentHasStudentAccess(parent.id, studentId);
      return studentModel.getById(studentId);
    }

    return this.ensureStudentOwnsRecord(appUser, studentId);
  },

  async ensureParentHasStudentAccess(parentId, studentId) {
    const students = await studentParentModel.getStudentsByParentId(parentId);
    const hasAccess = students.some(s => s.id === studentId);
    if (!hasAccess) {
      throw createHttpError(403, 'Parents can only access records of their linked children');
    }
  },

  async ensureStudentBelongsToClass(studentId, classId) {
    const enrolled = await enrollmentModel.isStudentEnrolledInClass(studentId, classId);
    if (!enrolled) {
      throw createHttpError(400, 'Student is not enrolled in the selected class');
    }
  },

  async ensureTeacherHasAssignmentAccess(teacherId, assignmentId) {
    const assignment = await assignmentModel.getById(assignmentId);
    await this.ensureTeacherHasClassSubjectAccess(teacherId, assignment.class_subject_id);
    return assignment;
  },

  // Returns the set of users whose billing rows the caller may see, or null for
  // admins (unrestricted). A parent covers themselves plus every linked child.
  async getBillingScopeUserIds(appUser) {
    if (appUser.role === 'admin') {
      return null;
    }

    const userIds = [appUser.id];

    if (appUser.role === 'parent') {
      const parent = await parentModel.getByUserId(appUser.id);
      if (parent) {
        const students = await studentParentModel.getStudentsByParentId(parent.id);
        students.forEach((student) => {
          if (student?.user_id) {
            userIds.push(student.user_id);
          }
        });
      }
    }

    return unique(userIds);
  },

  async ensureCanAccessInvoice(appUser, invoiceId) {
    const invoice = await invoiceModel.getById(invoiceId);
    const scopeUserIds = await this.getBillingScopeUserIds(appUser);

    if (scopeUserIds && !scopeUserIds.includes(invoice.user_id)) {
      throw createHttpError(403, 'You can only access invoices billed to your own account');
    }

    return invoice;
  },

  async ensureCanAccessPayment(appUser, paymentId) {
    const payment = await paymentModel.getById(paymentId);
    await this.ensureCanAccessInvoice(appUser, payment.invoice_id);
    return payment;
  },

  async ensureOwnsNotification(appUser, notificationId) {
    const notification = await notificationModel.getById(notificationId);

    if (appUser.role !== 'admin' && notification.user_id !== appUser.id) {
      throw createHttpError(403, 'You can only access your own notifications');
    }

    return notification;
  },

  async ensureIsConversationParticipant(appUser, messageId) {
    const message = await directMessageModel.getById(messageId);

    const { data, error } = await supabaseAdmin
      .from('conversation_participants')
      .select('user_id')
      .eq('conversation_id', message.conversation_id)
      .eq('user_id', appUser.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      throw createHttpError(403, 'You can only access messages in your own conversations');
    }

    return message;
  },

  // Leave requests are owned by the requesting user, and additionally readable by
  // a parent of the named student. Teachers/students never reach another family's row.
  async ensureCanAccessLeaveRequest(appUser, leaveRequestId) {
    const leaveRequest = await leaveRequestModel.getById(leaveRequestId);

    if (appUser.role === 'admin' || leaveRequest.user_id === appUser.id) {
      return leaveRequest;
    }

    if (appUser.role === 'parent' && leaveRequest.student_id) {
      const parent = await this.getParentProfile(appUser);
      await this.ensureParentHasStudentAccess(parent.id, leaveRequest.student_id);
      return leaveRequest;
    }

    throw createHttpError(403, 'You can only access your own leave requests');
  },

  // A requester may file leave for themselves, or a parent for a linked child.
  async ensureCanFileLeaveForStudent(appUser, studentId) {
    if (!studentId || appUser.role === 'admin') {
      return;
    }

    if (appUser.role === 'parent') {
      const parent = await this.getParentProfile(appUser);
      await this.ensureParentHasStudentAccess(parent.id, studentId);
      return;
    }

    if (appUser.role === 'student') {
      await this.ensureStudentOwnsRecord(appUser, studentId);
      return;
    }

    throw createHttpError(403, 'You cannot file a leave request for another student');
  }
};
