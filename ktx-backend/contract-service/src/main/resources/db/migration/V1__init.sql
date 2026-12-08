CREATE TABLE contracts (
    id BIGSERIAL PRIMARY KEY,
    contract_code VARCHAR(30) NOT NULL UNIQUE,
    student_id BIGINT NOT NULL,
    room_id BIGINT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    monthly_fee NUMERIC(15, 2) NOT NULL,
    deposit NUMERIC(15, 2) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT ck_contracts_dates CHECK (end_date > start_date)
);

CREATE INDEX idx_contracts_student_id ON contracts (student_id);
CREATE INDEX idx_contracts_room_id ON contracts (room_id);
CREATE INDEX idx_contracts_status ON contracts (status);
