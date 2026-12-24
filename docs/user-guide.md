# User guide

What each role can do, and how. To try it, use the
[demo logins](getting-started.md#5-sign-in).

- [Admins](#admins)
- [Teachers](#teachers)
- [Students](#students)
- [Parents](#parents)
- [Everyone](#everyone)

## Who can do what

| | Admin | Teacher | Student | Parent |
| --- | --- | --- | --- | --- |
| Accounts, classes, subjects, enrollments | manage | – | – | – |
| Timetable and calendar | manage | view | view | view, per child |
| Assignments and materials | – | manage | view, hand in | view, per child |
| Quizzes | – | create, review | take | view, per child |
| Grades | – | manage | own | per child |
| Attendance | – | record | own | per child |
| Report cards | generate, publish | view | own, once published | per child, once published |
| Leave requests | approve | view, for their students | – | submit |
| Announcements | publish | view | view | view, per child |
| Class discussions | take part, lock | take part, lock | take part | – |
| Direct messages | yes | yes | yes | yes |
| Invoices | create | – | – | view, pay |
| Analytics | whole school | own classes | – | – |
| Equipment, audit log | manage | – | – | – |

"Own" and "per child" are enforced by the server, not only hidden in the app.

## Admins

![The report cards page](images/admin-report-cards.png)

### Set up a school

The order matters, because each step uses the one before.

1. **Users:** create a login for each person, with a role and a temporary password.
2. **Students, Teachers, Parents:** create a profile for each login. On the **Parents** page, also
   link every parent to their children.
3. **Classes** and **Subjects:** create them, for example "Grade 9A" and "Mathematics".
4. **Class subjects:** choose which teacher teaches which subject in which class. Teachers only see
   classes they are assigned to here.
5. **Enrollments:** add students to classes.
6. **Calendar:** add the weekly timetable slots, and events such as holidays and exams.

Good to know:

- Giving a class subject to another teacher also hands over its assignments, quizzes, materials and
  discussions.
- Deleting a user deletes everything that belongs to them, including grades and invoices.
- There is no page for changing a password. Set a new one through `PUT /api/users/{id}` in
  [Swagger](../backend/README.md#api-documentation), or in the Supabase dashboard.

### Publish report cards

1. Open **Reports** and choose the student, class, term and academic year.
2. Select **Generate report card**. It starts as a draft that families cannot see.
3. Check it, then select **Publish**.

Each subject counts 60% coursework and 40% quizzes. If only one of them exists, it counts fully.
Generating the same card again replaces it and turns it back into a draft.

### Handle leave requests

Open **Leave requests** and approve or reject. Approving marks the student as excused on those days.
The app does not tell the family about the decision yet, so send them a message.

### Send announcements

Open **Announcements**, choose the audience and publish. The audience is everyone or one role, and
the people in it get a notification. A parent only sees announcements if a child is linked to them.

### Bill families

Open **Billing** and create an invoice for a student or parent. Parents see the invoices of their
children too.

No payment provider is connected. When a parent pays, the app records a *pending* payment, and an
admin confirms it through `PUT /api/payments/admin/{id}` in Swagger once the money has arrived.

### Lend equipment

Open **Asset management** and use **Assign** to give an item to a person. **Return** makes it available
again.

### Look into what happened

**Audit logs** lists every change with who made it, when, and whether it worked. **Analytics** shows
attendance, grades, enrollments and revenue. Both can be exported as CSV.

## Teachers

![The quizzes page](images/teacher-quizzes.png)

| To | Do this |
| --- | --- |
| Take attendance | **Attendance:** choose the class, student, date and status. One record per student, class and day |
| Set work | **Assignments:** choose the class and subject, add a title and due date |
| Share material | **Materials:** add a link or upload files |
| Grade work | **Grades:** choose the assignment and student, enter a score from 0 to 100 and feedback. The family is notified |
| Follow a class | **Analytics** and **Reports** |

### Give a quiz

1. Under **Quizzes**, save questions you want to reuse to the question bank. This is optional.
2. Under **Publish quiz**, choose the class and subject, and set the dates and the number of attempts.
   Add questions from the bank or new ones, then publish.
3. Multiple choice answers are scored at once. If there are essays, open **Review** to score them.
   Until then the attempt does not count toward the report card.

The time limit is shown but not enforced: an attempt is accepted until the due date, however long it
took.

## Students

![Taking a quiz](images/student-quiz.png)

| To | Do this |
| --- | --- |
| Hand in work | **My assignments:** choose the assignment, add a link, note or files, and submit |
| Take a quiz | **Quizzes:** select **Open**, answer and submit. You see how many attempts you have used |
| See results | **My grades**, **My attendance** and **Reports** |
| Ask the class | **Discussions:** start a thread or reply. A locked thread can only be read |

## Parents

![The parent dashboard](images/parent-dashboard.png)

The dashboard shows recent grades and attendance of every linked child. The other pages show one
child at a time; choose the child at the top.

| To | Do this |
| --- | --- |
| Report an absence | **Leave request:** choose the child and dates and give a reason. The school decides and tells you; an approved absence shows as excused under **Attendance** |
| Pay an invoice | **Financials:** pay an open invoice. It stays pending until the school confirms it |
| Save a report card | **Report cards:** download it as a PDF |

If you see no children, ask the school to link them to your account.

## Everyone

- **Messages:** write to any other person in the school.
- **Notifications:** the bell shows what is new. Select one to open its page.
- **Dark mode:** use the sun or moon button at the top.
- **Profile:** change your display name.
