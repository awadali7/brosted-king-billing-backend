-- Sample data for extra_income table
-- This provides example data for testing the extra income feature

-- Insert sample catering income
INSERT INTO extra_income (amount, source, description, date, payment_method, notes) VALUES
    (5000.00, 'catering', 'Corporate lunch catering for Tech Company', '2024-11-01', 'card', '50 people, vegetarian menu'),
    (8500.00, 'catering', 'Wedding reception catering', '2024-11-03', 'card', '150 guests, full course meal'),
    (3200.00, 'catering', 'Office party catering', '2024-11-05', 'upi', '30 people, snacks and beverages');

-- Insert sample tips income
INSERT INTO extra_income (amount, source, description, date, payment_method, notes) VALUES
    (1200.00, 'tips', 'Weekend tips collection', '2024-11-02', 'cash', 'Friday to Sunday collection'),
    (850.00, 'tips', 'Weekday tips collection', '2024-11-06', 'cash', 'Monday to Thursday collection'),
    (1500.00, 'tips', 'Holiday tips collection', '2024-11-08', 'cash', 'Special holiday bonus tips');

-- Insert sample events income
INSERT INTO extra_income (amount, source, description, date, payment_method, notes) VALUES
    (12000.00, 'events', 'Birthday party booking', '2024-11-04', 'card', 'Private dining area, 40 guests'),
    (15000.00, 'events', 'Corporate event dinner', '2024-11-07', 'card', 'Company annual dinner, 80 people'),
    (6500.00, 'events', 'Anniversary celebration', '2024-11-09', 'upi', 'Special menu for 25 guests');

-- Insert sample delivery income
INSERT INTO extra_income (amount, source, description, date, payment_method, notes) VALUES
    (2500.00, 'delivery', 'Bulk office delivery order', '2024-11-01', 'upi', '10 lunch boxes daily for a week'),
    (1800.00, 'delivery', 'Large family order delivery', '2024-11-05', 'card', 'Party order for 20 people'),
    (3200.00, 'delivery', 'Corporate breakfast delivery', '2024-11-08', 'card', 'Meeting breakfast for 35 people');

-- Insert sample other income
INSERT INTO extra_income (amount, source, description, date, payment_method, notes) VALUES
    (5000.00, 'other', 'Sale of used kitchen equipment', '2024-11-02', 'cash', 'Old mixer and food processor'),
    (2000.00, 'other', 'Recipe consultation fee', '2024-11-06', 'upi', 'Menu planning consultation'),
    (3500.00, 'other', 'Cooking class fees', '2024-11-09', 'card', 'Weekend cooking workshop, 15 participants');

