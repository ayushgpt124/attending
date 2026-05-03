# Security Specification

## Data Invariants
1. Users: Only Admins can create users. Users can only be read by themselves and Admins (except Admin can read all). Wait, teachers need to read students. We'll allow authenticated users to read users since this is an internal school system, but writes are restricted.
2. Subjects: Only Admins can create and delete subjects. Anyone can read subjects.
3. Enrollments: Only Admins can assign students to subjects. Students and Teachers can read enrollments.
4. Timetables: Only Admins can assign teachers to subjects. Students and Teachers can read timetables.
5. Attendances: Only Teachers assigned to a subject can create or update attendances for that subject. Students can read their own attendances. Teachers can read attendances for their subjects. Admins can read all.

## The "Dirty Dozen" Payloads
1. Unauthenticated read/write to any collection.
2. Non-admin trying to write to Users.
3. Teacher trying to write to Users.
4. Student trying to write to Users.
5. Non-admin trying to create a Subject.
6. Non-admin trying to create an Enrollment.
7. Non-admin trying to create a Timetable.
8. Student trying to create Attendance.
9. Teacher trying to create Attendance for a subject they don't teach.
10. Malicious payload with `isVerified: true` (Ghost field).
11. PII blanket read by unauthenticated.
12. Modifying immutable fields like createdAt.
