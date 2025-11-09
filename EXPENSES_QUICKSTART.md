# Expense Tracking Feature - Quick Start Guide

## 🎯 What's Been Added

A complete expense tracking system for your restaurant to manage all operational expenses:
- **Expense Categories** - Organize expenses (Utilities, Salaries, Ingredients, etc.)
- **Expense Records** - Track every expense with details
- **Analytics** - Get summaries by category, payment method, and trends
- **Vendor Management** - Track vendor names and receipts

## 📁 Files Added/Modified

### New Files Created:
1. **`routes/expenseRoutes.js`** - Main expense API
2. **`routes/expenseCategoryRoutes.js`** - Category management API
3. **`database/003_create_expense_categories_table.sql`** - Categories table
4. **`database/004_create_expenses_table.sql`** - Expenses table
5. **`database/005_sample_expenses_data.sql`** - Sample data (22 records)
6. **`database/setup_expenses.sh`** - Automated setup script

### Files Modified:
1. **`server.js`** - Added expense routes to the API

## 🚀 Quick Setup (3 Steps)

### Step 1: Create the Database Tables

**Option A: Using the setup script (easiest)**
```bash
cd database
chmod +x setup_expenses.sh
./setup_expenses.sh
```

**Option B: Manual SQL execution**
```bash
# Connect to your PostgreSQL database
psql -U your_username -d your_database

# Run these commands in order
\i database/003_create_expense_categories_table.sql
\i database/004_create_expenses_table.sql
\i database/005_sample_expenses_data.sql  # Optional sample data
```

### Step 2: Start the Server
```bash
npm start
```

### Step 3: Test the API

**Visit Swagger UI:**
```
http://localhost:3000/api-docs
```
Look for "Expenses" and "Expense Categories" sections

## 🧪 Quick Test

### Get expense categories:
```bash
curl http://localhost:3000/api/expenses/categories
```

### Create an expense:
```bash
curl -X POST http://localhost:3000/api/expenses \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5000,
    "category_id": 1,
    "description": "Monthly electricity bill",
    "payment_method": "bank_transfer",
    "vendor_name": "State Electricity Board"
  }'
```

### Get all expenses:
```bash
curl http://localhost:3000/api/expenses
```

### Get expense summary:
```bash
curl http://localhost:3000/api/expenses/summary
```

## 📊 Available API Endpoints

### Expense Categories
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses/categories` | Get all categories |
| GET | `/api/expenses/categories/:id` | Get single category |
| POST | `/api/expenses/categories` | Create category |
| PUT | `/api/expenses/categories/:id` | Update category |
| DELETE | `/api/expenses/categories/:id` | Delete category |

### Expenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/expenses` | Get all expenses (paginated, filterable) |
| GET | `/api/expenses/summary` | Get statistics and analytics |
| GET | `/api/expenses/:id` | Get single expense |
| POST | `/api/expenses` | Create expense |
| PUT | `/api/expenses/:id` | Update expense |
| DELETE | `/api/expenses/:id` | Delete expense |

## 📝 Default Expense Categories

The system comes with 10 pre-configured categories:

| Category | Description | Color |
|----------|-------------|-------|
| **Utilities** | Electricity, water, gas bills | 🔴 #FF6B6B |
| **Salaries** | Staff salaries and wages | 🔵 #4ECDC4 |
| **Ingredients** | Raw materials and food supplies | 🟦 #45B7D1 |
| **Rent** | Property rent and lease payments | 🟠 #FFA07A |
| **Equipment** | Kitchen equipment and maintenance | 🟢 #98D8C8 |
| **Marketing** | Advertising and promotions | 🟡 #F7DC6F |
| **Licenses** | Permits, licenses, certifications | 🟣 #BB8FCE |
| **Cleaning** | Cleaning supplies and services | 🔵 #85C1E2 |
| **Transportation** | Vehicle fuel and delivery costs | 🟡 #F8B739 |
| **Miscellaneous** | Other operational expenses | ⚪ #95A5A6 |

## 📈 Payment Methods

- `cash` - Cash payments
- `card` - Card payments (credit/debit)
- `upi` - UPI/digital wallet payments
- `cheque` - Cheque payments
- `bank_transfer` - Bank transfers
- `other` - Other payment methods

## 💡 Quick Examples

### Create a New Category
```bash
curl -X POST http://localhost:3000/api/expenses/categories \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Insurance",
    "description": "Business and liability insurance",
    "color": "#3498db",
    "icon": "shield"
  }'
```

### Track a Utility Bill
```json
POST /api/expenses
{
  "amount": 5000,
  "category_id": 1,
  "description": "Monthly electricity bill",
  "date": "2025-10-12",
  "payment_method": "bank_transfer",
  "vendor_name": "State Electricity Board",
  "receipt_number": "ELEC-2025-10-001",
  "notes": "October 2025 billing"
}
```

### Track a Salary Payment
```json
POST /api/expenses
{
  "amount": 45000,
  "category_id": 2,
  "description": "Chef salary - October",
  "date": "2025-10-01",
  "payment_method": "bank_transfer",
  "vendor_name": "Head Chef",
  "receipt_number": "SAL-OCT-001"
}
```

### Filter Expenses by Category
```bash
curl "http://localhost:3000/api/expenses?category_id=1"
```

### Get Expenses for Date Range
```bash
curl "http://localhost:3000/api/expenses?start_date=2025-10-01&end_date=2025-10-31"
```

## 🔍 Getting Expense Summary

The summary endpoint provides comprehensive analytics:

```bash
curl "http://localhost:3000/api/expenses/summary?start_date=2025-10-01&end_date=2025-10-31"
```

Returns:
- **Summary Statistics**: Total expenses, average, highest, lowest
- **By Category**: Breakdown of expenses per category
- **By Payment Method**: How expenses were paid
- **Daily Trend**: Daily expense patterns (last 30 days)

## 🎨 Integration Ideas

### Dashboard Widget - Today's Expenses
```javascript
const getTodayExpenses = async () => {
  const today = new Date().toISOString().split('T')[0];
  const response = await fetch(
    `/api/expenses/summary?start_date=${today}&end_date=${today}`
  );
  const data = await response.json();
  return data.data.summary.total_expenses;
};
```

### Category-wise Breakdown Chart
```javascript
const getExpensesByCategory = async (startDate, endDate) => {
  const response = await fetch(
    `/api/expenses/summary?start_date=${startDate}&end_date=${endDate}`
  );
  const data = await response.json();
  return data.data.by_category;
};
```

### Profit Calculation
```javascript
// Combine income and expenses for profit
const getProfit = async (startDate, endDate) => {
  // Get total income
  const incomeRes = await fetch(
    `/api/income/summary?start_date=${startDate}&end_date=${endDate}`
  );
  const income = await incomeRes.json();
  const totalIncome = parseFloat(income.data.summary.total_income);
  
  // Get total expenses
  const expenseRes = await fetch(
    `/api/expenses/summary?start_date=${startDate}&end_date=${endDate}`
  );
  const expenses = await expenseRes.json();
  const totalExpenses = parseFloat(expenses.data.summary.total_expenses);
  
  // Get bill revenue
  const billsRes = await fetch(
    `/api/bills?start_date=${startDate}&end_date=${endDate}&payment_status=paid`
  );
  const bills = await billsRes.json();
  const billRevenue = bills.data.reduce((sum, b) => sum + parseFloat(b.total_amount), 0);
  
  return {
    revenue: billRevenue + totalIncome,
    expenses: totalExpenses,
    profit: (billRevenue + totalIncome) - totalExpenses
  };
};
```

## ❓ Troubleshooting

### Tables not created
- Check database connection in `.env`
- Ensure PostgreSQL is running
- Verify you have CREATE TABLE permissions

### Can't create expense - Invalid category
- Categories must be active (`is_active = true`)
- Use GET `/api/expenses/categories` to see available categories

### Category deletion fails
- Cannot delete categories with existing expenses
- First reassign or delete all expenses in that category

## ✅ Checklist

- [ ] Database tables created (categories + expenses)
- [ ] Server restarted
- [ ] Categories endpoint tested
- [ ] First expense created
- [ ] Summary endpoint tested
- [ ] Documentation reviewed

## 🎊 You're Ready!

The expense tracking feature is now set up and ready to use. Start tracking all your restaurant's operational expenses!

### Next Steps:
1. ✅ Create your first expense
2. ✅ View expenses by category
3. ✅ Generate expense reports
4. ✅ Integrate with dashboard for profit/loss

For complete API documentation, see the Swagger UI at `/api-docs`.

f9966c624034fcaedf0b14c533cad9eea96e3717.rtfd