ALTER TABLE invoices
    ADD COLUMN student_name VARCHAR(100),
    ADD COLUMN student_code VARCHAR(30),
    ADD COLUMN room_number VARCHAR(20),
    ADD COLUMN building_name VARCHAR(100),
    ADD COLUMN paid_by BIGINT;
