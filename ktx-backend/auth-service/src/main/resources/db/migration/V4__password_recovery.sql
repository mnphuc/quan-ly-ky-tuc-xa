CREATE TABLE password_recovery (
    user_id BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    code_hash VARCHAR(100) NOT NULL,
    session_version BIGINT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
