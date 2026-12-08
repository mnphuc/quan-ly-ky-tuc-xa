ALTER TABLE contracts ADD COLUMN signed_file_name VARCHAR(255);
ALTER TABLE contracts ADD COLUMN signed_file_size BIGINT;
ALTER TABLE contracts ADD COLUMN signed_uploaded_at TIMESTAMP;

CREATE TABLE contract_documents (
    contract_id BIGINT PRIMARY KEY REFERENCES contracts (id) ON DELETE CASCADE,
    content_type VARCHAR(150) NOT NULL,
    data BYTEA NOT NULL
);
