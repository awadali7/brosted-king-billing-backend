-- Create expenses table for tracking all restaurant expenses
-- This table tracks expenses with category linkage, vendor info, and payment details

CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    amount DECIMAL(10, 2) NOT NULL CHECK (amount > 0),
    category_id INTEGER NOT NULL REFERENCES expense_categories(id),
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash', 'card', 'upi', 'cheque', 'bank_transfer', 'other')),
    vendor_name VARCHAR(255),
    receipt_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on date for faster filtering
CREATE INDEX idx_expenses_date ON expenses(date DESC);

-- Create index on category_id for faster filtering
CREATE INDEX idx_expenses_category_id ON expenses(category_id);

-- Create index on payment_method for faster filtering
CREATE INDEX idx_expenses_payment_method ON expenses(payment_method);

-- Create index on created_at for sorting
CREATE INDEX idx_expenses_created_at ON expenses(created_at DESC);

-- Create index on vendor_name for searching
CREATE INDEX idx_expenses_vendor_name ON expenses(vendor_name);

-- Create index on receipt_number for searching
CREATE INDEX idx_expenses_receipt_number ON expenses(receipt_number);

-- Add comment to table
COMMENT ON TABLE expenses IS 'Tracks all restaurant expenses with categorization, vendor details, and payment information';

-- Add comments to columns
COMMENT ON COLUMN expenses.amount IS 'Expense amount in currency';
COMMENT ON COLUMN expenses.category_id IS 'Reference to expense category (Utilities, Salaries, etc.)';
COMMENT ON COLUMN expenses.description IS 'Description of the expense';
COMMENT ON COLUMN expenses.date IS 'Date when the expense was incurred';
COMMENT ON COLUMN expenses.payment_method IS 'Payment method: cash, card, upi, cheque, bank_transfer, or other';
COMMENT ON COLUMN expenses.vendor_name IS 'Name of the vendor or supplier';
COMMENT ON COLUMN expenses.receipt_number IS 'Receipt or invoice number for reference';
COMMENT ON COLUMN expenses.notes IS 'Additional notes about the expense';

