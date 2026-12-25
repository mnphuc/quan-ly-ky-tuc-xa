CREATE UNIQUE INDEX uq_contract_open_student ON contracts(student_id) WHERE status IN ('ACTIVE','PENDING');
ALTER TABLE contracts ADD COLUMN transfer_in BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE contracts ADD COLUMN transfer_out BOOLEAN NOT NULL DEFAULT FALSE;
CREATE TABLE housing_applications (
    id BIGSERIAL PRIMARY KEY,
    student_id BIGINT NOT NULL,
    student_code VARCHAR(30) NOT NULL,
    student_name VARCHAR(100) NOT NULL,
    room_id BIGINT NOT NULL,
    room_label VARCHAR(150) NOT NULL,
    monthly_fee NUMERIC(15,2) NOT NULL,
    source_id BIGINT REFERENCES contracts(id),
    source_label VARCHAR(150),
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason VARCHAR(500) NOT NULL,
    status VARCHAR(20) NOT NULL,
    decision VARCHAR(500),
    reviewed_by BIGINT,
    contract_id BIGINT REFERENCES contracts(id),
    created_at TIMESTAMP NOT NULL,
    updated_at TIMESTAMP NOT NULL
);
CREATE UNIQUE INDEX uq_housing_waiting ON housing_applications(student_id) WHERE status = 'WAITING';
