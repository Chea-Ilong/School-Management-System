# Feature Audit

## Current Product Position

This project is now a usable **single-school MVP** with role-based access for:
- admin
- teacher
- student

It behaves like a lightweight school management system with LMS elements. It is **not** a full Moodle replacement.

## Verified Role Flows

### Admin
- can provision login users in-app
- can create student and teacher profiles by linking provisioned users
- can manage classes, subjects, enrollments, class-subject assignments, and announcements
- can manage recurring timetable slots for class-subjects
- can publish calendar events for all users or class/role-specific audiences
- can generate and publish report cards
- can review transcript history for a student
- can participate in and moderate class discussions

### Teacher
- can view only assigned classes
- can view only students from assigned classes
- can create attendance, assignments, and grades within assigned teaching scope
- can publish course materials for assigned class-subjects
- can upload files to course materials
- can build reusable quiz-bank questions
- can create multiple-choice and essay quizzes for assigned class-subjects
- can define quiz attempt limits
- can review auto-scored and manually graded quiz attempts from students in assigned teaching scope
- can review submissions for assignments in assigned class-subjects
- can read timetable slots for assigned class-subjects
- can read calendar events visible to their role and classes
- can read announcements visible to their role and classes
- can read report cards for assigned classes
- can create, reply to, and lock class discussions

### Student
- can view only enrolled classes
- can view only own attendance and grades
- can view assignments for enrolled classes only
- can read course materials for enrolled classes
- can take multiple-choice and essay quizzes for enrolled classes within attempt limits
- can see own quiz attempt history and scores
- can create and update own assignment submissions
- can upload submission files
- can read weekly timetable slots for enrolled classes
- can read calendar events visible to their role and classes
- can read announcements visible to their role and classes
- can read published report cards and transcript history
- can participate in class discussions allowed by class membership

## What Is Still Missing Compared With Moodle

These are product gaps, not integration bugs:
- parent/guardian accounts
- audit logs and advanced notifications
- richer quiz tooling such as randomized question pools, timed exam sessions, and proctoring
- timetable conflict detection and staff scheduling depth
- richer transcript/report features such as GPA policies, promotion rules, and printable exports
- direct messaging, notifications, and parent communication channels

## Practical Conclusion

For a real school MVP, the current feature set is coherent if the target is:
- basic student records
- class and subject setup
- teacher assignment
- attendance tracking
- assignment publishing
- quiz publishing with manual review where needed
- calendar and timetable publishing
- course material publishing
- assignment submission tracking
- quiz attempt tracking
- report-card publishing
- class discussion threads
- storage-backed file uploads for course materials and submissions
- grade entry
- announcements

If the target is **Moodle-level LMS depth**, the current system is still below that scope, but it now covers the practical MVP layers schools usually need first.
