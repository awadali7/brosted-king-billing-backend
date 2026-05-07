-- ============================================================
-- Complete Schema Migration
-- Run this on the server to create all required tables
-- Safe to run multiple times (uses IF NOT EXISTS)
-- ============================================================

-- 1. Categories (menu categories)
CREATE TABLE IF NOT EXISTS categories (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Menu Items
CREATE TABLE IF NOT EXISTS menu_items (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    price NUMERIC(10,2) NOT NULL,
    make_price NUMERIC(10,2) NOT NULL DEFAULT 0,
    category_id INTEGER REFERENCES categories(id),
    is_available BOOLEAN DEFAULT true,
    image_url VARCHAR(500),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Combos
CREATE TABLE IF NOT EXISTS combos (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    make_price NUMERIC(10,2) NOT NULL CHECK (make_price > 0),
    price NUMERIC(10,2) NOT NULL CHECK (price > 0),
    is_available BOOLEAN DEFAULT true,
    image_url TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT price_greater_than_make_price CHECK (price > make_price)
);

-- 4. Combo Items (links combos to menu items)
CREATE TABLE IF NOT EXISTS combo_items (
    id SERIAL PRIMARY KEY,
    combo_id INTEGER NOT NULL REFERENCES combos(id) ON DELETE CASCADE,
    item_id INTEGER NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (combo_id, item_id)
);

-- 5. Bills
CREATE TABLE IF NOT EXISTS bills (
    id SERIAL PRIMARY KEY,
    bill_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(255) NOT NULL DEFAULT '',
    customer_phone VARCHAR(20),
    customer_email VARCHAR(255),
    subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
    discount_percentage NUMERIC(5,2) DEFAULT 0,
    discount_amount NUMERIC(10,2) DEFAULT 0,
    tax_percentage NUMERIC(5,2) DEFAULT 0,
    tax_amount NUMERIC(10,2) DEFAULT 0,
    total_amount NUMERIC(10,2) NOT NULL,
    payment_method VARCHAR(20) DEFAULT 'cash'
        CHECK (payment_method IN ('cash','card','upi','other')),
    payment_status VARCHAR(20) DEFAULT 'paid'
        CHECK (payment_status IN ('paid','pending','cancelled')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 6. Bill Items
CREATE TABLE IF NOT EXISTS bill_items (
    id SERIAL PRIMARY KEY,
    bill_id INTEGER NOT NULL REFERENCES bills(id) ON DELETE CASCADE,
    item_id INTEGER NOT NULL,
    item_type VARCHAR(20) NOT NULL CHECK (item_type IN ('menu_item','combo')),
    item_name VARCHAR(255) NOT NULL,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL,
    total_price NUMERIC(10,2) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 7. Settings
CREATE TABLE IF NOT EXISTS settings (
    id SERIAL PRIMARY KEY,
    setting_key VARCHAR(100) NOT NULL UNIQUE,
    setting_value TEXT NOT NULL,
    setting_type VARCHAR(20) DEFAULT 'string'
        CHECK (setting_type IN ('string','number','boolean')),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 8. Extra Income
CREATE TABLE IF NOT EXISTS extra_income (
    id SERIAL PRIMARY KEY,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    source VARCHAR(20) NOT NULL
        CHECK (source IN ('catering','tips','events','delivery','other')),
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'cash'
        CHECK (payment_method IN ('cash','card','upi','other')),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 9. Expense Categories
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

-- 10. Expenses
CREATE TABLE IF NOT EXISTS expenses (
    id SERIAL PRIMARY KEY,
    amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
    category_id INTEGER NOT NULL REFERENCES expense_categories(id),
    description TEXT,
    date DATE NOT NULL DEFAULT CURRENT_DATE,
    payment_method VARCHAR(20) NOT NULL DEFAULT 'cash'
        CHECK (payment_method IN ('cash','card','upi','cheque','bank_transfer','other')),
    vendor_name VARCHAR(255),
    receipt_number VARCHAR(100),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 11. Users
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'staff'
        CHECK (role IN ('admin','manager','staff')),
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================
-- Indexes (all use IF NOT EXISTS — safe to re-run)
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_menu_items_category    ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_available   ON menu_items(is_available);
CREATE INDEX IF NOT EXISTS idx_combos_available        ON combos(is_available);
CREATE INDEX IF NOT EXISTS idx_combo_items_combo_id    ON combo_items(combo_id);
CREATE INDEX IF NOT EXISTS idx_combo_items_item_id     ON combo_items(item_id);
CREATE INDEX IF NOT EXISTS idx_bills_bill_number        ON bills(bill_number);
CREATE INDEX IF NOT EXISTS idx_bills_created_at         ON bills(created_at);
CREATE INDEX IF NOT EXISTS idx_bills_customer_name      ON bills(customer_name);
CREATE INDEX IF NOT EXISTS idx_bills_customer_phone     ON bills(customer_phone);
CREATE INDEX IF NOT EXISTS idx_bills_payment_status     ON bills(payment_status);
CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id       ON bill_items(bill_id);
CREATE INDEX IF NOT EXISTS idx_bill_items_item_id       ON bill_items(item_id);
CREATE INDEX IF NOT EXISTS idx_settings_key             ON settings(setting_key);
CREATE INDEX IF NOT EXISTS idx_extra_income_date        ON extra_income(date DESC);
CREATE INDEX IF NOT EXISTS idx_extra_income_source      ON extra_income(source);
CREATE INDEX IF NOT EXISTS idx_expense_categories_name  ON expense_categories(name);
CREATE INDEX IF NOT EXISTS idx_expenses_date            ON expenses(date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category_id     ON expenses(category_id);
CREATE INDEX IF NOT EXISTS idx_users_username           ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email              ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role               ON users(role);

-- ============================================================
-- Default data (INSERT only if not already present)
-- ============================================================

-- Default settings
INSERT INTO settings (setting_key, setting_value, setting_type, description)
VALUES
    ('restaurant_name',  'My Restaurant',  'string',  'Restaurant name shown on bills'),
    ('currency_symbol',  '₹',              'string',  'Currency symbol'),
    ('tax_percentage',   '5',              'number',  'Default tax percentage'),
    ('bill_prefix',      'BILL',           'string',  'Prefix for bill numbers'),
    ('address',          '',               'string',  'Restaurant address'),
    ('phone',            '',               'string',  'Restaurant phone number'),
    ('email',            '',               'string',  'Restaurant email address')
ON CONFLICT (setting_key) DO NOTHING;

-- Default expense categories
INSERT INTO expense_categories (name, description, color, icon)
VALUES
    ('Utilities',      'Electricity, water, gas',        '#FF6B6B', 'bolt'),
    ('Salaries',       'Staff salaries and wages',        '#4ECDC4', 'users'),
    ('Ingredients',    'Raw materials and food supplies', '#45B7D1', 'shopping-cart'),
    ('Rent',           'Property rent and lease',         '#FFA07A', 'home'),
    ('Equipment',      'Kitchen equipment & maintenance', '#98D8C8', 'wrench'),
    ('Marketing',      'Advertising and promotions',      '#F7DC6F', 'megaphone'),
    ('Licenses',       'Permits and certifications',      '#BB8FCE', 'file-text'),
    ('Cleaning',       'Cleaning supplies and services',  '#85C1E2', 'droplet'),
    ('Transportation', 'Vehicle fuel and delivery costs', '#F8B739', 'truck'),
    ('Miscellaneous',  'Other operational expenses',      '#95A5A6', 'more-horizontal')
ON CONFLICT (name) DO NOTHING;

-- Default admin user (password: Admin@123)
INSERT INTO users (username, email, password_hash, full_name, role)
VALUES ('admin', 'admin@restaurant.com',
        '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi',
        'System Administrator', 'admin')
ON CONFLICT (username) DO NOTHING;

-- ============================================================
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '====================================';
    RAISE NOTICE ' Migration complete!';
    RAISE NOTICE ' All tables created (if not exist)';
    RAISE NOTICE ' Default data inserted';
    RAISE NOTICE '====================================';
    RAISE NOTICE ' Default admin login:';
    RAISE NOTICE '   username : admin';
    RAISE NOTICE '   password : Admin@123';
    RAISE NOTICE ' Change this password after first login!';
    RAISE NOTICE '====================================';
END $$;
