#!/bin/bash

# Setup script for Expense Tracking feature
# This script creates expense_categories and expenses tables and optionally loads sample data

echo "🚀 Setting up Expense Tracking feature..."
echo ""

# Check if .env file exists
if [ ! -f ../.env ]; then
    echo "❌ Error: .env file not found!"
    echo "Please create a .env file with database credentials."
    exit 1
fi

# Load environment variables
export $(cat ../.env | grep -v '^#' | xargs)

# Check if required variables are set
if [ -z "$DB_HOST" ] || [ -z "$DB_NAME" ] || [ -z "$DB_USER" ]; then
    echo "❌ Error: Database environment variables not set!"
    echo "Required variables: DB_HOST, DB_NAME, DB_USER, DB_PASSWORD"
    exit 1
fi

echo "📊 Database Configuration:"
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo ""

# Set PGPASSWORD for automatic authentication
export PGPASSWORD=$DB_PASSWORD

# Create expense_categories table
echo "1️⃣  Creating expense_categories table..."
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f 003_create_expense_categories_table.sql

if [ $? -eq 0 ]; then
    echo "✅ Expense categories table created successfully!"
else
    echo "❌ Error creating expense categories table!"
    exit 1
fi

echo ""

# Create expenses table
echo "2️⃣  Creating expenses table..."
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f 004_create_expenses_table.sql

if [ $? -eq 0 ]; then
    echo "✅ Expenses table created successfully!"
else
    echo "❌ Error creating expenses table!"
    exit 1
fi

echo ""

# Ask if user wants to load sample data
read -p "Do you want to load sample data? (y/n): " load_sample

if [ "$load_sample" = "y" ] || [ "$load_sample" = "Y" ]; then
    echo ""
    echo "3️⃣  Loading sample data..."
    psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f 005_sample_expenses_data.sql
    
    if [ $? -eq 0 ]; then
        echo "✅ Sample data loaded successfully!"
    else
        echo "❌ Error loading sample data!"
        exit 1
    fi
else
    echo "⏭️  Skipping sample data..."
fi

echo ""
echo "✨ Expense Tracking feature setup complete!"
echo ""
echo "📚 Next steps:"
echo "   1. Start the server: npm start"
echo "   2. View API docs: http://localhost:3000/api-docs"
echo "   3. Test endpoints:"
echo "      - Categories: http://localhost:3000/api/expenses/categories"
echo "      - Expenses: http://localhost:3000/api/expenses"
echo ""
echo "📖 For more information, see: EXPENSES_README.md"

