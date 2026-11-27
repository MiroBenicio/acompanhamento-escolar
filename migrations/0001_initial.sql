PRAGMA foreign_keys = ON;
CREATE TABLE users (id TEXT PRIMARY KEY, name TEXT NOT NULL, username TEXT NOT NULL UNIQUE, role TEXT NOT NULL CHECK(role IN ('teacher','student')), password_hash TEXT NOT NULL, salt TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE subjects (id TEXT PRIMARY KEY, name TEXT NOT NULL, teacher_id TEXT NOT NULL REFERENCES users(id), UNIQUE(name, teacher_id));
CREATE TABLE enrollments (subject_id TEXT NOT NULL REFERENCES subjects(id) ON DELETE CASCADE, student_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, PRIMARY KEY(subject_id, student_id));
CREATE TABLE grades (id TEXT PRIMARY KEY, subject_id TEXT NOT NULL, student_id TEXT NOT NULL, label TEXT NOT NULL, score REAL NOT NULL CHECK(score >= 0 AND score <= 10), created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP, FOREIGN KEY(subject_id, student_id) REFERENCES enrollments(subject_id, student_id) ON DELETE CASCADE);
CREATE INDEX grades_enrollment ON grades(subject_id, student_id);
