import { accessService } from '../../shared/access/access.service.js';
import { attendanceModel } from '../attendance/attendance.model.js';
import { enrollmentModel } from '../enrollments/enrollment.model.js';
import { leaveRequestModel } from './leaveRequest.model.js';
import { paginateRows } from '../../shared/utils/pagination.js';

const enumerateDates = (startDate, endDate) => {
  const result = [];
  const cursor = new Date(startDate);
  const end = new Date(endDate);
  while (cursor <= end) {
    result.push(cursor.toISOString().slice(0, 10));
    cursor.setDate(cursor.getDate() + 1);
  }
  return result;
};

export const leaveRequestService = {
  // A teacher may see their own requests plus those of students enrolled in a class
  // they are assigned to — never the whole table.
  async listForTeacher(appUser, filters) {
    const teacher = await accessService.getTeacherProfile(appUser);
    const classIds = await accessService.getTeacherClassIds(teacher.id);
    const enrollments = classIds.length ? await enrollmentModel.getByClassIds(classIds) : [];
    const studentIds = [...new Set(enrollments.map((row) => row.student_id).filter(Boolean))];

    // Two queries are merged, so paging happens after the merge rather than in either one.
    const { page, limit, ...unpaged } = filters;
    const own = await leaveRequestModel.getAll({ ...unpaged, user_id: appUser.id });
    if (!studentIds.length) return paginateRows(own, { page, limit });

    const fromStudents = await leaveRequestModel.getByStudentIds(studentIds, filters.status);

    const seen = new Set();
    const merged = [...own, ...fromStudents].filter((row) => {
      if (seen.has(row.id)) return false;
      seen.add(row.id);
      return true;
    });
    return paginateRows(merged, { page, limit });
  },

  // Marks each day of an approved leave as excused in the student's current class.
  async excuseAttendance(studentId, startDate, endDate) {
    const classId = await enrollmentModel.getLatestClassId(studentId);
    if (!classId) return;

    for (const date of enumerateDates(startDate, endDate)) {
      await attendanceModel.markExcused({ studentId, classId, date });
    }
  }
};
