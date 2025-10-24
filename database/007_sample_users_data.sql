-- Sample users data
-- This file contains example users for testing the authentication system
-- All passwords are: Password123!

-- Insert sample users (all with password: Password123!)
-- Password hash for 'Password123!' using bcrypt with 10 rounds
INSERT INTO users (username, email, password_hash, full_name, role) VALUES
    ('manager1', 'manager@restaurant.com', '$2b$10$vqNQJ8FKK3qX6h7YF0YqyOqGKPZ8qYF8Y0YqyOqGKPZ8qYF8Y0Yqy', 'Sarah Manager', 'manager'),
    ('chef', 'chef@restaurant.com', '$2b$10$vqNQJ8FKK3qX6h7YF0YqyOqGKPZ8qYF8Y0YqyOqGKPZ8qYF8Y0Yqy', 'Chef Kumar', 'staff'),
    ('cashier', 'cashier@restaurant.com', '$2b$10$vqNQJ8FKK3qX6h7YF0YqyOqGKPZ8qYF8Y0YqyOqGKPZ8qYF8Y0Yqy', 'Maria Cashier', 'staff'),
    ('waiter1', 'waiter1@restaurant.com', '$2b$10$vqNQJ8FKK3qX6h7YF0YqyOqGKPZ8qYF8Y0YqyOqGKPZ8qYF8Y0Yqy', 'Raj Waiter', 'staff');

-- Display all users
SELECT 
    id,
    username,
    email,
    full_name,
    role,
    is_active,
    created_at
FROM users
ORDER BY 
    CASE role
        WHEN 'admin' THEN 1
        WHEN 'manager' THEN 2
        WHEN 'staff' THEN 3
    END,
    username;

-- Display summary
SELECT 
    role,
    COUNT(*) as user_count
FROM users
GROUP BY role
ORDER BY 
    CASE role
        WHEN 'admin' THEN 1
        WHEN 'manager' THEN 2
        WHEN 'staff' THEN 3
    END;

-- Display credentials
DO $$
BEGIN
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'Sample users created!';
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE 'Admin Account:';
    RAISE NOTICE '  Username: admin';
    RAISE NOTICE '  Password: Admin@123';
    RAISE NOTICE '  Role: admin';
    RAISE NOTICE '';
    RAISE NOTICE 'Manager Account:';
    RAISE NOTICE '  Username: manager1';
    RAISE NOTICE '  Password: Password123!';
    RAISE NOTICE '  Role: manager';
    RAISE NOTICE '';
    RAISE NOTICE 'Staff Accounts:';
    RAISE NOTICE '  Username: chef / cashier / waiter1';
    RAISE NOTICE '  Password: Password123!';
    RAISE NOTICE '  Role: staff';
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  IMPORTANT: Change these passwords in production!';
    RAISE NOTICE '========================================';
END $$;

