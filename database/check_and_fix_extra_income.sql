-- Check what columns exist in extra_income table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'extra_income' 
ORDER BY ordinal_position;

-- If the table structure is wrong, drop and recreate it
-- Uncomment the lines below to fix:

-- DROP TABLE IF EXISTS extra_income CASCADE;

-- CREATE TABLE extra_income (
--     id SERIAL PRIMARY KEY,
--     amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
--     source VARCHAR(20) NOT NULL CHECK (source IN ('catering', 'tips', 'events', 'delivery', 'other')),
--     description TEXT,
--     date DATE NOT NULL DEFAULT CURRENT_DATE,
--     payment_method VARCHAR(20) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'upi', 'other')),
--     notes TEXT,
--     created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
--     updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
-- );

-- CREATE INDEX IF NOT EXISTS idx_extra_income_date ON extra_income(date DESC);
-- CREATE INDEX IF NOT EXISTS idx_extra_income_source ON extra_income(source);
-- CREATE INDEX IF NOT EXISTS idx_extra_income_payment_method ON extra_income(payment_method);
-- CREATE INDEX IF NOT EXISTS idx_extra_income_created_at ON extra_income(created_at DESC);

