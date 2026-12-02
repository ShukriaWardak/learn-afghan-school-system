-- Run on the selected database after migrations 003, 004, 005 and 009.
ALTER TABLE users MODIFY role
 ENUM('super_admin','zone_admin','branch_admin','department_user','teacher') NOT NULL;

CREATE TABLE IF NOT EXISTS teacher_accounts (
 user_id BIGINT UNSIGNED PRIMARY KEY,
 personnel_id BIGINT UNSIGNED NOT NULL UNIQUE,
 FOREIGN KEY (user_id) REFERENCES users(id),
 FOREIGN KEY (personnel_id) REFERENCES personnel(id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS teacher_assignments (
 id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 personnel_id BIGINT UNSIGNED NOT NULL,
 class_id INT UNSIGNED NOT NULL,
 subject VARCHAR(120) NOT NULL,
 UNIQUE KEY uq_teacher_class_subject (personnel_id, class_id, subject),
 FOREIGN KEY (personnel_id) REFERENCES personnel(id),
 FOREIGN KEY (class_id) REFERENCES class_register(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS class_enrollments (
 class_id INT UNSIGNED NOT NULL,
 student_id BIGINT UNSIGNED NOT NULL,
 PRIMARY KEY (class_id, student_id),
 FOREIGN KEY (class_id) REFERENCES class_register(id),
 FOREIGN KEY (student_id) REFERENCES students(id)
) ENGINE=InnoDB;
