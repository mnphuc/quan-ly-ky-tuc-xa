CREATE TABLE room_utility_bills (
    id BIGSERIAL PRIMARY KEY,
    room_id BIGINT NOT NULL,
    billing_month INT NOT NULL,
    billing_year INT NOT NULL,
    electricity_usage NUMERIC(12, 2) NOT NULL,
    water_usage NUMERIC(12, 2) NOT NULL,
    electricity_amount NUMERIC(15, 2) NOT NULL,
    water_amount NUMERIC(15, 2) NOT NULL,
    occupant_count INT NOT NULL,
    norm_factor NUMERIC(8, 4) NOT NULL,
    period_days INT NOT NULL,
    total_person_days INT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_room_utility_bills_room_period UNIQUE (room_id, billing_month, billing_year),
    CONSTRAINT ck_room_utility_bills_occupants CHECK (occupant_count >= 1)
);

CREATE TABLE utility_allocations (
    id BIGSERIAL PRIMARY KEY,
    room_bill_id BIGINT NOT NULL REFERENCES room_utility_bills (id) ON DELETE CASCADE,
    contract_id BIGINT NOT NULL,
    student_id BIGINT NOT NULL,
    days_stayed INT NOT NULL,
    electricity_share NUMERIC(15, 2) NOT NULL,
    water_share NUMERIC(15, 2) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_utility_allocations_bill_contract UNIQUE (room_bill_id, contract_id),
    CONSTRAINT ck_utility_allocations_days CHECK (days_stayed >= 1)
);

ALTER TABLE invoices ADD COLUMN days_stayed INT;
ALTER TABLE invoices ADD COLUMN period_days INT;
