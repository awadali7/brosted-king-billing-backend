-- Create extra_income table for tracking additional restaurant income
-- This table tracks income from sources other than regular bills

CREATE TABLE IF NOT EXISTS extra_income (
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

-- Create index on date for faster filtering
CREATE INDEX IF NOT EXISTS idx_extra_income_date ON extra_income(date DESC);

-- Create index on source for faster filtering
CREATE INDEX IF NOT EXISTS idx_extra_income_source ON extra_income(source);

-- Create index on payment_method for faster filtering
CREATE INDEX IF NOT EXISTS idx_extra_income_payment_method ON extra_income(payment_method);

-- Create index on created_at for sorting
CREATE INDEX IF NOT EXISTS idx_extra_income_created_at ON extra_income(created_at DESC);

-- Add comment to table
COMMENT ON TABLE extra_income IS 'Tracks additional restaurant income from catering, tips, events, delivery, and other sources';

-- Add comments to columns
COMMENT ON COLUMN extra_income.amount IS 'Income amount in currency';
COMMENT ON COLUMN extra_income.source IS 'Source of income: catering, tips, events, delivery, or other';
COMMENT ON COLUMN extra_income.description IS 'Description of the income';
COMMENT ON COLUMN extra_income.date IS 'Date when the income was received';
COMMENT ON COLUMN extra_income.payment_method IS 'Payment method: cash, card, upi, or other';
COMMENT ON COLUMN extra_income.notes IS 'Additional notes about the income';

