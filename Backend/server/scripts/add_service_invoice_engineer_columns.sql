-- Adds Service Engineer columns to service_invoice (safe to run multiple times)

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'service_invoice' AND COLUMN_NAME = 'service_engineer_id'
)
ALTER TABLE service_invoice ADD service_engineer_id INT NULL;

IF NOT EXISTS (
    SELECT 1 FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_NAME = 'service_invoice' AND COLUMN_NAME = 'service_engineer_name'
)
ALTER TABLE service_invoice ADD service_engineer_name NVARCHAR(250) NULL;
