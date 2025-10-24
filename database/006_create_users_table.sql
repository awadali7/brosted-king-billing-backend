-- Create users table for authentication
-- This table manages user accounts with role-based access control

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'manager', 'staff')),
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster lookups
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);

-- Add comments to table
COMMENT ON TABLE users IS 'User accounts with role-based access control for restaurant management system';

-- Add comments to columns
COMMENT ON COLUMN users.username IS 'Unique username for login';
COMMENT ON COLUMN users.email IS 'Unique email address';
COMMENT ON COLUMN users.password_hash IS 'Bcrypt hashed password';
COMMENT ON COLUMN users.full_name IS 'User''s full name';
COMMENT ON COLUMN users.role IS 'User role: admin (full access), manager (operations), staff (limited)';
COMMENT ON COLUMN users.is_active IS 'Whether user account is active';
COMMENT ON COLUMN users.last_login IS 'Timestamp of last successful login';

-- Insert default admin user (password: Admin@123)
-- Password hash for 'Admin@123' using bcrypt with 10 rounds
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
    ('admin', 'mailtoawadali@gmail.com', '$2b$10$rXKm5nFqh0YhvY5c0Oe0Mu9KqYZJYx4E1sP8YHXK2WQGPJLp8gR0O', 'System Administrator', 'admin');

-- Display created admin user
SELECT id, username, email, full_name, role, is_active, created_at
FROM users
WHERE username = 'admin';

-- Display instructions
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Users table created successfully!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Default admin account created:';
    RAISE NOTICE '  Username: admin';
    RAISE NOTICE '  Password: Admin@123';
    RAISE NOTICE '  Email: admin@restaurant.com';
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  IMPORTANT: Change the admin password immediately!';
    RAISE NOTICE '';
    RAISE NOTICE 'Use the /api/auth/change-password endpoint';
    RAISE NOTICE 'or create a new admin user and delete this one.';
    RAISE NOTICE '========================================';
END $$;

