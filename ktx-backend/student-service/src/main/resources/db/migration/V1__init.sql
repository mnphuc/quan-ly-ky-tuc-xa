CREATE TABLE students (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT,
    student_code VARCHAR(30) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) NOT NULL,
    date_of_birth DATE,
    phone VARCHAR(20),
    email VARCHAR(100),
    faculty VARCHAR(100),
    class_name VARCHAR(50),
    hometown VARCHAR(150),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_students_user_id ON students (user_id);
CREATE INDEX idx_students_faculty ON students (faculty);
