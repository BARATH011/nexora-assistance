-- =====================================================================
-- Add balance tracking to service_invoice (mirrors spare_invoice / sales_invoice)
-- Needed so Incoming Payment can track partial payments against Service
-- Invoice the same way it already does for Spare Invoice and Sales Invoice.
-- Run this on every tenant database that has a service_invoice table
-- (the app selects the database per request via the x-database header).
-- =====================================================================

IF NOT EXISTS (
    SELECT * FROM sys.columns
    WHERE object_id = OBJECT_ID('service_invoice') AND name = 'paid_amount'
)
BEGIN
    ALTER TABLE service_invoice ADD paid_amount FLOAT NULL DEFAULT 0;
END

IF NOT EXISTS (
    SELECT * FROM sys.columns
    WHERE object_id = OBJECT_ID('service_invoice') AND name = 'balance_amount'
)
BEGIN
    ALTER TABLE service_invoice ADD balance_amount FLOAT NULL;
END

-- Backfill existing rows: nothing has been paid against them yet, so the
-- outstanding balance starts out equal to the invoice total.
UPDATE service_invoice
SET
    paid_amount = ISNULL(paid_amount, 0),
    balance_amount = ISNULL(balance_amount, total)
WHERE balance_amount IS NULL OR paid_amount IS NULL;
