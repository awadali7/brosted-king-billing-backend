#!/bin/bash

# Extra Income Table Setup Script
# This script creates the extra_income table and optionally loads sample data

echo "=========================================="
echo "Extra Income Table Setup"
echo "=========================================="
echo ""

# Load environment variables if .env exists
if [ -f ../.env ]; then
    export $(cat ../.env | grep -v '^#' | xargs)
    echo "✓ Loaded environment variables from .env"
else
    echo "⚠ Warning: .env file not found, using default PostgreSQL connection"
fi

# Set default values if environment variables are not set
DB_HOST=${DB_HOST:-localhost}
DB_PORT=${DB_PORT:-5432}
DB_NAME=${DB_NAME:-restaurant_db}
DB_USER=${DB_USER:-postgres}

echo "Database Configuration:"
echo "  Host: $DB_HOST"
echo "  Port: $DB_PORT"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo ""

# Step 1: Create extra_income table
echo "Step 1: Creating extra_income table..."
PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f 001_create_extra_income_table.sql

if [ $? -eq 0 ]; then
    echo "✓ Extra income table created successfully"
else
    echo "✗ Failed to create extra income table"
    exit 1
fi

echo ""

# Step 2: Ask if user wants to load sample data
read -p "Do you want to load sample data? (y/n): " load_sample

if [ "$load_sample" = "y" ] || [ "$load_sample" = "Y" ]; then
    echo "Step 2: Loading sample data..."
    PGPASSWORD=$DB_PASSWORD psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f 002_sample_extra_income_data.sql
    
    if [ $? -eq 0 ]; then
        echo "✓ Sample data loaded successfully"
    else
        echo "✗ Failed to load sample data"
        exit 1
    fi
else
    echo "⊘ Skipped sample data loading"
fi

echo ""
echo "=========================================="
echo "✓ Extra Income Setup Complete!"
echo "=========================================="
echo ""
echo "You can now:"
echo "  - Start your server: npm start"
echo "  - Test the API: http://localhost:3000/api/income"
echo "  - View API docs: http://localhost:3000/api-docs"
echo ""

