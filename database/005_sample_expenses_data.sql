-- Sample data for expenses table
-- This file contains example data for testing the expense tracking feature

-- Insert sample expenses (assuming category IDs from 1-10 based on default categories)
INSERT INTO expenses (amount, category_id, description, date, payment_method, vendor_name, receipt_number, notes) VALUES
    -- Utilities
    (5000.00, 1, 'Monthly electricity bill', '2025-10-05', 'bank_transfer', 'State Electricity Board', 'ELEC-2025-10-001', 'October 2025'),
    (2500.00, 1, 'Water bill - October', '2025-10-08', 'bank_transfer', 'Municipal Water Supply', 'WAT-2025-10-001', 'Regular monthly payment'),
    (3200.00, 1, 'LPG gas cylinders', '2025-10-10', 'cash', 'Gas Supplier Co.', 'GAS-2025-234', '10 commercial cylinders'),
    
    -- Salaries
    (45000.00, 2, 'Chef salary - October', '2025-10-01', 'bank_transfer', 'Head Chef', 'SAL-OCT-001', 'Monthly salary'),
    (25000.00, 2, 'Waitstaff salaries', '2025-10-01', 'cash', 'Service Staff', 'SAL-OCT-002', '3 waiters monthly pay'),
    (20000.00, 2, 'Kitchen helper wages', '2025-10-01', 'cash', 'Kitchen Staff', 'SAL-OCT-003', '2 helpers monthly wages'),
    
    -- Ingredients
    (12000.00, 3, 'Vegetables and fruits', '2025-10-11', 'cash', 'Fresh Produce Market', 'FP-2025-445', 'Weekly stock'),
    (8500.00, 3, 'Meat and chicken', '2025-10-09', 'card', 'Quality Meats Ltd', 'QM-2025-892', 'Fresh meat order'),
    (6000.00, 3, 'Rice and grains', '2025-10-07', 'bank_transfer', 'Wholesale Grains', 'WG-2025-123', '100kg basmati rice'),
    (4200.00, 3, 'Spices and condiments', '2025-10-06', 'upi', 'Spice Traders', 'ST-2025-567', 'Monthly spice stock'),
    
    -- Rent
    (50000.00, 4, 'Restaurant rent - October', '2025-10-01', 'bank_transfer', 'Property Owner', 'RENT-OCT-2025', 'Monthly rent'),
    
    -- Equipment
    (15000.00, 5, 'Commercial oven repair', '2025-10-08', 'card', 'Kitchen Equipment Services', 'KES-2025-334', 'Oven maintenance'),
    (3500.00, 5, 'New kitchen utensils', '2025-10-10', 'cash', 'Restaurant Supplies', 'RS-2025-889', 'Pots, pans, knives'),
    
    -- Marketing
    (8000.00, 6, 'Social media advertising', '2025-10-03', 'card', 'Digital Marketing Agency', 'DMA-2025-112', 'October campaign'),
    (2000.00, 6, 'Printed flyers and menus', '2025-10-05', 'cash', 'Print Shop', 'PS-2025-445', '1000 flyers, 500 menus'),
    
    -- Licenses
    (5000.00, 7, 'Food safety certificate renewal', '2025-10-02', 'bank_transfer', 'Food Authority', 'FA-2025-CERT', 'Annual renewal'),
    
    -- Cleaning
    (1500.00, 8, 'Cleaning supplies', '2025-10-04', 'cash', 'Cleaning Supplies Store', 'CSS-2025-678', 'Detergents, sanitizers'),
    (3000.00, 8, 'Deep cleaning service', '2025-10-09', 'upi', 'Professional Cleaners', 'PC-2025-234', 'Monthly deep clean'),
    
    -- Transportation
    (4000.00, 9, 'Delivery vehicle fuel', '2025-10-11', 'card', 'Gas Station', 'GS-2025-1234', 'Monthly fuel expenses'),
    (1200.00, 9, 'Vehicle maintenance', '2025-10-07', 'cash', 'Auto Service Center', 'ASC-2025-445', 'Oil change and service'),
    
    -- Miscellaneous
    (2500.00, 10, 'Office supplies', '2025-10-06', 'cash', 'Stationery Store', 'SS-2025-789', 'Papers, pens, registers'),
    (1800.00, 10, 'Waste disposal', '2025-10-10', 'cash', 'Waste Management', 'WM-2025-334', 'Monthly waste service');

-- Display summary after insertion
SELECT 
    ec.name as category,
    COUNT(e.id) as total_records,
    SUM(e.amount) as total_amount,
    AVG(e.amount) as average_amount
FROM expenses e
JOIN expense_categories ec ON e.category_id = ec.id
GROUP BY ec.name
ORDER BY total_amount DESC;

-- Display total expenses
SELECT 
    COUNT(*) as total_expense_records,
    SUM(amount) as total_expenses,
    AVG(amount) as average_expense
FROM expenses;

