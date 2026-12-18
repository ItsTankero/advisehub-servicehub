-- Reproducible Seed Data for AdviseHub (J1, J2, J3 Demonstration)
INSERT INTO advising_requests (
    student_id, student_name, student_email, course_code, category,
    urgency, description, status, advisor_name, advisor_note, created_at, updated_at
) VALUES
(
    '241715',
    'Baraa Hesham',
    'baraa.hesham@msa.edu.eg',
    'CSE5531',
    'Schedule Conflict',
    'High',
    'Lab group B overlaps with Embedded Systems tutorial on Tuesday at 11:00 AM. Requesting section swap.',
    'In Review',
    'Dr. Ahmed Ayoub',
    'Checking available seats in Lecture Group A lab slot before finalizing transfer.',
    '2026-10-25 09:15:00',
    '2026-10-26 14:20:00'
),
(
    '240062',
    'Abdelrahman Atef',
    'abdelrahman.atef@msa.edu.eg',
    'CSE362c',
    'Course Overload',
    'Medium',
    'Requesting approval to register 21 credit hours for Fall 2026 with cumulative GPA 3.45.',
    'Resolved',
    'Dr. Ahmed Ayoub',
    'Verified transcript GPA >= 3.20 requirement. Overload petition approved and signed in SIS.',
    '2026-10-20 11:00:00',
    '2026-10-22 16:05:00'
),
(
    '242109',
    'Mariam Tarek',
    'mariam.tarek@msa.edu.eg',
    'CSE401a',
    'Prerequisite Waiver',
    'Critical',
    'Completed equivalent Data Networks course during summer exchange; requesting co-requisite override.',
    'Open',
    '',
    '',
    '2026-10-28 10:30:00',
    '2026-10-28 10:30:00'
),
(
    '239841',
    'Youssef Khaled',
    'youssef.khaled@msa.edu.eg',
    'CSE499b',
    'Graduation Audit',
    'Low',
    'Requesting verification of remaining elective credits required before Spring 2027 graduation.',
    'Open',
    '',
    '',
    '2026-10-29 13:45:00',
    '2026-10-29 13:45:00'
);
