-- AdviseHub Persistent SQLite Schema (CSE5531 / CSE362c)
CREATE TABLE IF NOT EXISTS advising_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id TEXT NOT NULL CHECK(length(student_id) = 6),
    student_name TEXT NOT NULL CHECK(length(trim(student_name)) >= 3),
    student_email TEXT NOT NULL CHECK(student_email LIKE '%@msa.edu.eg'),
    course_code TEXT NOT NULL CHECK(length(trim(course_code)) >= 5),
    category TEXT NOT NULL CHECK(category IN (
        'Course Overload',
        'Prerequisite Waiver',
        'Schedule Conflict',
        'Graduation Audit',
        'Academic Probation'
    )),
    urgency TEXT NOT NULL CHECK(urgency IN ('Low', 'Medium', 'High', 'Critical')),
    description TEXT NOT NULL CHECK(length(trim(description)) >= 15),
    status TEXT NOT NULL DEFAULT 'Open' CHECK(status IN ('Open', 'In Review', 'Resolved')),
    advisor_name TEXT DEFAULT '',
    advisor_note TEXT DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_requests_status ON advising_requests(status);
CREATE INDEX IF NOT EXISTS idx_requests_category ON advising_requests(category);
CREATE INDEX IF NOT EXISTS idx_requests_student_id ON advising_requests(student_id);
