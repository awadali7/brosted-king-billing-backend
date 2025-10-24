# Extra Income Feature - Quick Start Guide

## 🎯 What's Been Added

A complete extra income tracking system for your restaurant to manage income from sources other than regular bills:
- Catering orders
- Staff tips
- Private events
- Special deliveries
- Other income sources

## 📁 Files Added/Modified

### New Files Created:
1. **`routes/incomeRoutes.js`** - Complete API routes for income management
2. **`database/001_create_extra_income_table.sql`** - Database table creation
3. **`database/002_sample_extra_income_data.sql`** - Sample data for testing
4. **`database/EXTRA_INCOME_README.md`** - Complete API documentation
5. **`database/setup_extra_income.sh`** - Automated setup script

### Files Modified:
1. **`server.js`** - Added income routes to the API

## 🚀 Quick Setup (3 Steps)

### Step 1: Create the Database Table

**Option A: Using the setup script (easiest)**
```bash
cd database
chmod +x setup_extra_income.sh
./setup_extra_income.sh
```

**Option B: Manual SQL execution**
```bash
# Connect to your PostgreSQL database
psql -U your_username -d your_database

# Run this command
\i database/001_create_extra_income_table.sql

# Optionally load sample data
\i database/002_sample_extra_income_data.sql
```

**Option C: Using psql with environment variables**
```bash
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f database/001_create_extra_income_table.sql
psql -h $DB_HOST -U $DB_USER -d $DB_NAME -f database/002_sample_extra_income_data.sql
```

### Step 2: Start the Server
```bash
npm start
```

You should see:
```
🚀 Server is running on http://localhost:3000
📚 API Documentation: http://localhost:3000/api-docs
```

### Step 3: Test the API

**Visit Swagger UI:**
```
http://localhost:3000/api-docs
```
Look for the "Income" section to test the endpoints interactively.

## 🧪 Quick Test

### Create an income record:
```bash
curl -X POST http://localhost:3000/api/income \
  -H "Content-Type: application/json" \
  -d '{
    "amount": 5000,
    "source": "catering",
    "description": "Corporate lunch catering",
    "payment_method": "card"
  }'
```

### Get all income records:
```bash
curl http://localhost:3000/api/income
```

### Get income summary:
```bash
curl http://localhost:3000/api/income/summary
```

## 📊 Available API Endpoints

All endpoints are available at `http://localhost:3000/api/income`

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/income` | Get all income records (with pagination & filters) |
| GET | `/api/income/summary` | Get income statistics and summaries |
| GET | `/api/income/:id` | Get a specific income record |
| POST | `/api/income` | Create a new income record |
| PUT | `/api/income/:id` | Update an income record |
| DELETE | `/api/income/:id` | Delete an income record |

## 📝 Quick Examples

### Creating Income Records

**Catering Income:**
```json
POST /api/income
{
  "amount": 5000,
  "source": "catering",
  "description": "Corporate lunch catering",
  "payment_method": "card",
  "notes": "50 people, vegetarian menu"
}
```

**Tips Collection:**
```json
POST /api/income
{
  "amount": 1200,
  "source": "tips",
  "description": "Weekend tips collection",
  "payment_method": "cash"
}
```

**Event Booking:**
```json
POST /api/income
{
  "amount": 8500,
  "source": "events",
  "description": "Birthday party booking",
  "date": "2025-10-15",
  "payment_method": "upi",
  "notes": "Private dining area, 30 guests"
}
```

### Filtering Data

**Get catering income for October:**
```
GET /api/income?source=catering&start_date=2025-10-01&end_date=2025-10-31
```

**Get all cash payments:**
```
GET /api/income?payment_method=cash
```

**Paginated results:**
```
GET /api/income?page=2&limit=10
```

## 📈 Income Sources

The system supports 5 income sources:

| Source | Description | Example |
|--------|-------------|---------|
| `catering` | External catering orders | Corporate lunches, party catering |
| `tips` | Staff tips and gratuities | Daily tips, service charges |
| `events` | Private events and bookings | Birthday parties, corporate events |
| `delivery` | Special delivery orders | Bulk orders, office deliveries |
| `other` | Miscellaneous income | Equipment sales, special services |

## 💳 Payment Methods

- `cash` - Cash payments
- `card` - Card payments (credit/debit)
- `upi` - UPI/digital wallet payments
- `other` - Other payment methods

## 🔍 Getting Income Summary

The summary endpoint provides powerful analytics:

```bash
curl "http://localhost:3000/api/income/summary?start_date=2025-10-01&end_date=2025-10-31"
```

Returns:
- Total income amount
- Average income per transaction
- Highest and lowest income
- Breakdown by source
- Breakdown by payment method
- Number of transactions

## 📚 Full Documentation

For complete API documentation with all examples, see:
- **`database/EXTRA_INCOME_README.md`** - Complete API reference
- **`http://localhost:3000/api-docs`** - Interactive Swagger UI

## 🎨 Integration Ideas

### Dashboard Integration
Combine regular bill revenue with extra income for complete financial overview:

```javascript
// Get total income (bills + extra income)
const getTotalIncome = async (startDate, endDate) => {
  // Get bill revenue
  const billsResponse = await fetch(
    `/api/bills?start_date=${startDate}&end_date=${endDate}&payment_status=paid`
  );
  const bills = await billsResponse.json();
  const billRevenue = bills.data.reduce((sum, bill) => sum + parseFloat(bill.total_amount), 0);
  
  // Get extra income
  const incomeResponse = await fetch(
    `/api/income/summary?start_date=${startDate}&end_date=${endDate}`
  );
  const income = await incomeResponse.json();
  const extraIncome = parseFloat(income.data.summary.total_income);
  
  return billRevenue + extraIncome;
};
```

### Reports
Generate comprehensive income reports by combining:
- Regular bill sales
- Catering orders
- Event bookings
- Tips collected
- Other income sources

## ❓ Troubleshooting

### Table creation fails
- Check your database connection settings in `.env`
- Ensure PostgreSQL is running
- Verify you have CREATE TABLE permissions

### Can't access API
- Ensure the server is running (`npm start`)
- Check the port (default: 3000)
- Verify no firewall blocking

### Data not appearing
- Check if sample data was loaded
- Try creating a record manually via API
- Check PostgreSQL logs for errors

## 🎉 You're Ready!

The extra income feature is now set up and ready to use. Start tracking all your restaurant's income sources in one place!

### Next Steps:
1. ✅ Test the API endpoints
2. ✅ Create your first income records
3. ✅ Generate income summaries
4. ✅ Integrate with your frontend/dashboard

For questions or issues, refer to the full documentation in `EXTRA_INCOME_README.md`.

