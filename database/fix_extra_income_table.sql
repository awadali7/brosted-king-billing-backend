-- Fix extra_income table by dropping and recreating with correct structure
-- This will delete any existing data in the table

DROP TABLE IF EXISTS extra_income CASCADE;

CREATE TABLE extra_income (
    id SERIAL PRIMARY KEY,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    source VARCHAR(20) NOT NULL CHECK (source IN ('catering', 'tips', 'events', 'delivery', 'other')),
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'upi', 'other')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes
CREATE INDEX idx_extra_income_date ON extra_income(date DESC);
CREATE INDEX idx_extra_income_source ON extra_income(source);
CREATE INDEX idx_extra_income_payment_method ON extra_income(payment_method);
CREATE INDEX idx_extra_income_created_at ON extra_income(created_at DESC);

-- Add comments
COMMENT ON TABLE extra_income IS 'Tracks additional restaurant income from catering, tips, events, delivery, and other sources';
COMMENT ON COLUMN extra_income.amount IS 'Income amount in currency';
COMMENT ON COLUMN extra_income.source IS 'Source of income: catering, tips, events, delivery, or other';

SELECT 'Table extra_income recreated successfully with correct structure' AS status;

