import express from 'express';
import { requireAuth } from '../../shared/middlewares/auth.middleware.js';
import { requireRole } from '../../shared/middlewares/role.middleware.js';
import { parentController } from './parent.controller.js';
import { parentCreateRules, studentParentLinkRules } from './parent.validators.js';
import { studentTranscriptRules } from '../../shared/validation/rules.js';

const router = express.Router();

router.use(requireAuth);

// Admin routes
router.get('/', requireRole('admin'), parentController.getAllParents);
router.post('/', requireRole('admin'), parentCreateRules, parentController.create);
router.get('/:parentId/students', requireRole('admin'), parentController.getLinkedStudents);
router.post('/:parentId/students/:studentId', requireRole('admin'), studentParentLinkRules, parentController.linkStudent);
router.delete('/:parentId/students/:studentId', requireRole('admin'), parentController.unlinkStudent);

// Parent/Admin routes
router.get('/students', requireRole('parent', 'admin'), parentController.getMyStudents);
router.get('/students/:studentId/attendance', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentAttendance);
router.get('/students/:studentId/grades', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentGrades);
router.get('/students/:studentId/report-cards', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentReportCards);
router.get('/students/:studentId/assignments', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentAssignments);
router.get('/students/:studentId/materials', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentMaterials);
router.get('/students/:studentId/timetable', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentTimetable);
router.get('/students/:studentId/quizzes', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentQuizzes);
router.get('/students/:studentId/announcements', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentAnnouncements);
router.get('/students/:studentId/calendar-events', requireRole('parent', 'admin'), studentTranscriptRules, parentController.getStudentCalendarEvents);

export default router;
