#!/bin/bash

# Setup script for Authentication System
# This script creates the users table and optionally loads sample users

echo "🚀 Setting up Authentication System..."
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

# Check if JWT_SECRET is set
if [ -z "$JWT_SECRET" ]; then
    echo "⚠️  Warning: JWT_SECRET not set in .env file!"
    echo "Please add JWT_SECRET to your .env file for production."
    echo "Example: JWT_SECRET=your-super-secret-key-here"
    echo ""
    read -p "Continue anyway? (y/n): " continue_setup
    if [ "$continue_setup" != "y" ] && [ "$continue_setup" != "Y" ]; then
        exit 1
    fi
fi

echo "📊 Database Configuration:"
echo "   Host: $DB_HOST"
echo "   Database: $DB_NAME"
echo "   User: $DB_USER"
echo ""

# Set PGPASSWORD for automatic authentication
export PGPASSWORD=$DB_PASSWORD

# Create users table
echo "1️⃣  Creating users table..."
psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f 006_create_users_table.sql

if [ $? -eq 0 ]; then
    echo "✅ Users table created successfully!"
else
    echo "❌ Error creating users table!"
    exit 1
fi

echo ""

# Ask if user wants to load sample data
read -p "Do you want to load sample users? (y/n): " load_sample

if [ "$load_sample" = "y" ] || [ "$load_sample" = "Y" ]; then
    echo ""
    echo "2️⃣  Loading sample users..."
    psql -h "$DB_HOST" -U "$DB_USER" -d "$DB_NAME" -f 007_sample_users_data.sql
    
    if [ $? -eq 0 ]; then
        echo "✅ Sample users loaded successfully!"
    else
        echo "❌ Error loading sample users!"
        exit 1
    fi
else
    echo "⏭️  Skipping sample users..."
fi

echo ""
echo "✨ Authentication system setup complete!"
echo ""
echo "📚 Next steps:"
echo "   1. Start the server: npm start"
echo "   2. Test login: POST http://localhost:3000/api/auth/login"
echo "   3. View API docs: http://localhost:3000/api-docs"
echo ""
echo "🔐 Default admin credentials:"
echo "   Username: admin"
echo "   Password: Admin@123"
echo ""
echo "⚠️  IMPORTANT: Change the default password immediately!"
echo "   Use: POST /api/auth/change-password"
echo ""
echo "📖 For more information, see: AUTH_README.md"

