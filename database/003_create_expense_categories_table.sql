-- Create expense_categories table for categorizing expenses
-- This table manages categories like Utilities, Salaries, Rent, Ingredients, etc.

CREATE TABLE IF NOT EXISTS expense_categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    color VARCHAR(7),
    icon VARCHAR(50),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create index on name for faster lookups
CREATE INDEX idx_expense_categories_name ON expense_categories(name);

-- Create index on is_active for filtering
CREATE INDEX idx_expense_categories_is_active ON expense_categories(is_active);

-- Add comment to table
COMMENT ON TABLE expense_categories IS 'Categories for organizing restaurant expenses (Utilities, Salaries, Ingredients, etc.)';

-- Add comments to columns
COMMENT ON COLUMN expense_categories.name IS 'Category name (e.g., Utilities, Salaries)';
COMMENT ON COLUMN expense_categories.description IS 'Description of what this category includes';
COMMENT ON COLUMN expense_categories.color IS 'Hex color code for UI display (e.g., #FF6B6B)';
COMMENT ON COLUMN expense_categories.icon IS 'Icon identifier for UI display';
COMMENT ON COLUMN expense_categories.is_active IS 'Whether this category is currently active';

-- Insert default expense categories
INSERT INTO expense_categories (name, description, color, icon) VALUES
    ('Utilities', 'Electricity, water, gas bills', '#FF6B6B', 'bolt'),
    ('Salaries', 'Staff salaries and wages', '#4ECDC4', 'users'),
    ('Ingredients', 'Raw materials and food supplies', '#45B7D1', 'shopping-cart'),
    ('Rent', 'Property rent and lease payments', '#FFA07A', 'home'),
    ('Equipment', 'Kitchen equipment and maintenance', '#98D8C8', 'wrench'),
    ('Marketing', 'Advertising and promotions', '#F7DC6F', 'megaphone'),
    ('Licenses', 'Permits, licenses, and certifications', '#BB8FCE', 'file-text'),
    ('Cleaning', 'Cleaning supplies and services', '#85C1E2', 'droplet'),
    ('Transportation', 'Vehicle fuel and delivery costs', '#F8B739', 'truck'),
    ('Miscellaneous', 'Other operational expenses', '#95A5A6', 'more-horizontal');

