CREATE TABLE buildings (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(20) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    gender_restriction VARCHAR(10) NOT NULL DEFAULT 'ANY',
    floors INT NOT NULL,
    description VARCHAR(500),
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE rooms (
    id BIGSERIAL PRIMARY KEY,
    building_id BIGINT NOT NULL REFERENCES buildings (id),
    room_number VARCHAR(20) NOT NULL,
    floor INT NOT NULL,
    room_type VARCHAR(20) NOT NULL,
    capacity INT NOT NULL,
    current_occupancy INT NOT NULL DEFAULT 0,
    price_per_month NUMERIC(15, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uk_rooms_building_number UNIQUE (building_id, room_number),
    CONSTRAINT ck_rooms_occupancy CHECK (current_occupancy >= 0 AND current_occupancy <= capacity)
);

CREATE INDEX idx_rooms_status ON rooms (status);
