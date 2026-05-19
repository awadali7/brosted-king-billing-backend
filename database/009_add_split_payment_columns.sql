-- Migration: Add split payment amount columns to bills table
-- Run this once against your database

ALTER TABLE bills
    ADD COLUMN IF NOT EXISTS split_cash_amount  DECIMAL(10,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS split_upi_amount   DECIMAL(10,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS split_card_amount  DECIMAL(10,2) DEFAULT 0,
    ADD COLUMN IF NOT EXISTS split_other_amount DECIMAL(10,2) DEFAULT 0;

-- Allow 'split' as a valid payment_method value
-- If your column has a CHECK constraint, update it:
-- ALTER TABLE bills DROP CONSTRAINT IF EXISTS bills_payment_method_check;
-- ALTER TABLE bills ADD CONSTRAINT bills_payment_method_check
--     CHECK (payment_method IN ('cash', 'card', 'upi', 'other', 'split'));
