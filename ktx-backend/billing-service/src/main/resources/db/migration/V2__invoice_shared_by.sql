ALTER TABLE invoices ADD COLUMN shared_by INT NOT NULL DEFAULT 1;
ALTER TABLE invoices ADD CONSTRAINT ck_invoices_shared_by CHECK (shared_by >= 1);
