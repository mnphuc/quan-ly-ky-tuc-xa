CREATE TABLE utility_readings (
    id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL,
    reading_month INT NOT NULL,
    reading_year INT NOT NULL,
    electricity_old NUMERIC(12, 2) NOT NULL,
    electricity_new NUMERIC(12, 2) NOT NULL,
    water_old NUMERIC(12, 2) NOT NULL,
    water_new NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_utility_readings_room_period UNIQUE (room_id, reading_month, reading_year),
    CONSTRAINT ck_utility_readings_electricity CHECK (electricity_new >= electricity_old),
    CONSTRAINT ck_utility_readings_water CHECK (water_new >= water_old)
);

CREATE TABLE invoices (
    id BIGSERIAL PRIMARY KEY,
    invoice_code VARCHAR(40) NOT NULL UNIQUE,
    contract_id BIGINT NOT NULL,
    room_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    billing_month INT NOT NULL,
    billing_year INT NOT NULL,
    room_fee NUMERIC(15, 2) NOT NULL,
    electricity_fee NUMERIC(15, 2) NOT NULL,
    water_fee NUMERIC(15, 2) NOT NULL,
    service_fee NUMERIC(15, 2) NOT NULL,
    total_amount NUMERIC(15, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'UNPAID',
    due_date DATE NOT NULL,
    paid_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_invoices_contract_period UNIQUE (contract_id, billing_month, billing_year)
);

CREATE INDEX idx_invoices_student_id ON invoices (student_id);
CREATE INDEX idx_invoices_status_due_date ON invoices (status, due_date);
