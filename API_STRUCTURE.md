# 🏗️ Restaurant Billing App - Complete API Structure

## 📡 API Overview

Base URL: `http://localhost:3000`

---

## 🗺️ Complete Endpoint Map

```
http://localhost:3000
│
├── /                              [GET]    Health check & API info
│
├── /api-docs                      [GET]    Swagger UI Documentation
│
├── /api/categories                         Category Management
│   ├── GET    /                            Get all categories
│   ├── GET    /:id                         Get category by ID
│   ├── POST   /                            Create category
│   ├── PUT    /:id                         Update category
│   └── DELETE /:id                         Delete category
│
├── /api/items                              Menu Items Management
│   ├── GET    /                            Get all items (with filters)
│   ├── GET    /:id                         Get item by ID
│   ├── GET    /category/:categoryId        Get items by category
│   ├── POST   /                            Create item
│   ├── PUT    /:id                         Update item
│   └── DELETE /:id                         Delete item
│
├── /api/combos                             Combo Meals Management
│   ├── GET    /                            Get all combos
│   ├── GET    /:id                         Get combo by ID
│   ├── POST   /                            Create combo
│   ├── PUT    /:id                         Update combo
│   └── DELETE /:id                         Delete combo
│
├── /api/bills                              Billing Management
│   ├── GET    /                            Get all bills (paginated)
│   ├── GET    /today                       Get today's bills + summary
│   ├── GET    /search                      Search bills
│   ├── GET    /:id                         Get bill by ID
│   ├── GET    /:id/print                   Get bill for printing
│   ├── POST   /                            Create bill
│   ├── POST   /:id/send-email              Send bill via email
│   ├── PUT    /:id                         Update bill
│   └── DELETE /:id                         Delete bill
│
├── /api/settings                           Settings Management
│   ├── GET    /                            Get all settings
│   ├── GET    /:key                        Get setting by key
│   ├── PUT    /:key                        Update setting
│   └── PUT    /bulk/update                 Update multiple settings
│
└── /api/income                      ⭐ NEW - Extra Income Management
    ├── GET    /                            Get all income (paginated)
    ├── GET    /summary                     Get income statistics
    ├── GET    /:id                         Get income by ID
    ├── POST   /                            Create income record
    ├── PUT    /:id                         Update income
    └── DELETE /:id                         Delete income
```

---

## 🎯 Income API Details (NEW!)

### Endpoint: `/api/income`

#### 1. GET `/api/income` - Get All Income Records
**Query Parameters:**
- `page` (integer) - Page number (default: 1)
- `limit` (integer) - Records per page (default: 20)
- `source` (string) - Filter by: catering, tips, events, delivery, other
- `start_date` (YYYY-MM-DD) - Filter from date
- `end_date` (YYYY-MM-DD) - Filter to date

**Example:**
```
GET /api/income?source=catering&start_date=2025-10-01&end_date=2025-10-31&page=1&limit=10
```

**Response:**
```json
{
  "success": true,
  "message": "Income records retrieved successfully",
  "data": [...],
  "pagination": {
    "current_page": 1,
    "total_pages": 5,
    "total_items": 50,
    "items_per_page": 10
  }
}
```

---

#### 2. GET `/api/income/summary` - Get Income Statistics
**Query Parameters:**
- `start_date` (YYYY-MM-DD) - Filter from date
- `end_date` (YYYY-MM-DD) - Filter to date

**Example:**
```
GET /api/income/summary?start_date=2025-10-01&end_date=2025-10-31
```

**Response:**
```json
{
  "success": true,
  "message": "Income summary retrieved successfully",
  "data": {
    "summary": {
      "total_records": "45",
      "total_income": "125000.00",
      "average_income": "2777.78",
      "highest_income": "15000.00",
      "lowest_income": "500.00"
    },
    "by_source": [
      {"source": "catering", "count": "15", "total_amount": "50000.00"},
      {"source": "events", "count": "10", "total_amount": "45000.00"}
    ],
    "by_payment_method": [
      {"payment_method": "card", "count": "20", "total_amount": "60000.00"},
      {"payment_method": "cash", "count": "15", "total_amount": "35000.00"}
    ]
  }
}
```

---

#### 3. GET `/api/income/:id` - Get Single Income Record
**Example:**
```
GET /api/income/1
```

**Response:**
```json
{
  "success": true,
  "message": "Income record retrieved successfully",
  "data": {
    "id": 1,
    "amount": "5000.00",
    "source": "catering",
    "description": "Corporate lunch catering",
    "date": "2025-10-12",
    "payment_method": "card",
    "notes": "50 people, vegetarian menu",
    "created_at": "2025-10-12T10:30:00.000Z",
    "updated_at": "2025-10-12T10:30:00.000Z"
  }
}
```

---

#### 4. POST `/api/income` - Create Income Record
**Required Fields:**
- `amount` (number, > 0)
- `source` (string: catering, tips, events, delivery, other)

**Optional Fields:**
- `description` (string)
- `date` (YYYY-MM-DD, defaults to today)
- `payment_method` (string: cash, card, upi, other, defaults to cash)
- `notes` (string)

**Request Body:**
```json
{
  "amount": 5000,
  "source": "catering",
  "description": "Corporate lunch catering",
  "date": "2025-10-12",
  "payment_method": "card",
  "notes": "50 people, vegetarian menu"
}
```

**Response:** Created income record (201)

---

#### 5. PUT `/api/income/:id` - Update Income Record
**All Fields Optional:**

**Request Body:**
```json
{
  "amount": 5500,
  "description": "Corporate lunch catering - Updated",
  "notes": "60 people, vegetarian menu"
}
```

**Response:** Updated income record (200)

---

#### 6. DELETE `/api/income/:id` - Delete Income Record
**Example:**
```
DELETE /api/income/1
```

**Response:**
```json
{
  "success": true,
  "message": "Income record deleted successfully"
}
```

---

## 📊 Data Models

### Income Record Schema
```typescript
{
  id: number;                 // Auto-generated
  amount: number;             // Required, > 0
  source: string;             // Required: catering|tips|events|delivery|other
  description?: string;       // Optional
  date: string;               // YYYY-MM-DD, defaults to today
  payment_method: string;     // cash|card|upi|other, defaults to cash
  notes?: string;             // Optional
  created_at: timestamp;      // Auto-generated
  updated_at: timestamp;      // Auto-updated
}
```

### Income Sources
- `catering` - External catering orders
- `tips` - Staff tips and gratuities
- `events` - Private events and party bookings
- `delivery` - Special delivery orders
- `other` - Miscellaneous income

### Payment Methods
- `cash` - Cash payments
- `card` - Credit/Debit card
- `upi` - UPI/Digital wallets
- `other` - Other payment methods

---

## 🔄 Common Workflows

### 1. Daily Income Tracking
```
1. POST /api/income - Add catering order
2. POST /api/income - Add tips collection
3. GET /api/income/summary?start_date=today - View daily summary
```

### 2. Monthly Reports
```
1. GET /api/income/summary?start_date=2025-10-01&end_date=2025-10-31
2. GET /api/bills?start_date=2025-10-01&end_date=2025-10-31
3. Combine data for complete revenue report
```

### 3. Source Analysis
```
1. GET /api/income?source=catering - View all catering income
2. GET /api/income?source=events - View all event income
3. GET /api/income/summary - Compare all sources
```

---

## 🎨 Frontend Integration Examples

### React/Next.js Component
```jsx
const IncomeTracker = () => {
  const [income, setIncome] = useState([]);
  
  useEffect(() => {
    fetch('http://localhost:3000/api/income?page=1&limit=10')
      .then(res => res.json())
      .then(data => setIncome(data.data));
  }, []);
  
  return (
    <div>
      {income.map(item => (
        <div key={item.id}>
          <h3>{item.source}: ₹{item.amount}</h3>
          <p>{item.description}</p>
        </div>
      ))}
    </div>
  );
};
```

### Dashboard Summary Widget
```jsx
const IncomeSummary = () => {
  const [summary, setSummary] = useState(null);
  
  useEffect(() => {
    const today = new Date().toISOString().split('T')[0];
    fetch(`http://localhost:3000/api/income/summary?start_date=${today}&end_date=${today}`)
      .then(res => res.json())
      .then(data => setSummary(data.data.summary));
  }, []);
  
  return (
    <div className="summary-card">
      <h2>Today's Extra Income</h2>
      <h1>₹{summary?.total_income || 0}</h1>
      <p>{summary?.total_records || 0} transactions</p>
    </div>
  );
};
```

---

## 🧪 Testing Examples

### Using cURL

**Create:**
```bash
curl -X POST http://localhost:3000/api/income \
  -H "Content-Type: application/json" \
  -d '{"amount":5000,"source":"catering","payment_method":"card"}'
```

**Read:**
```bash
curl http://localhost:3000/api/income
```

**Update:**
```bash
curl -X PUT http://localhost:3000/api/income/1 \
  -H "Content-Type: application/json" \
  -d '{"amount":5500}'
```

**Delete:**
```bash
curl -X DELETE http://localhost:3000/api/income/1
```

### Using JavaScript Fetch

```javascript
// Create income
const createIncome = async (data) => {
  const response = await fetch('http://localhost:3000/api/income', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify(data)
  });
  return response.json();
};

// Get summary
const getSummary = async (startDate, endDate) => {
  const response = await fetch(
    `http://localhost:3000/api/income/summary?start_date=${startDate}&end_date=${endDate}`
  );
  return response.json();
};

// Filter by source
const getBySource = async (source) => {
  const response = await fetch(
    `http://localhost:3000/api/income?source=${source}`
  );
  return response.json();
};
```

---

## 📈 Analytics Queries

### Total Income Comparison
```javascript
async function compareIncome(startDate, endDate) {
  // Regular bills
  const billsRes = await fetch(
    `/api/bills?start_date=${startDate}&end_date=${endDate}&payment_status=paid`
  );
  const bills = await billsRes.json();
  const billTotal = bills.data.reduce((sum, b) => sum + parseFloat(b.total_amount), 0);
  
  // Extra income
  const incomeRes = await fetch(
    `/api/income/summary?start_date=${startDate}&end_date=${endDate}`
  );
  const income = await incomeRes.json();
  const extraTotal = parseFloat(income.data.summary.total_income);
  
  return {
    bills: billTotal,
    extra: extraTotal,
    total: billTotal + extraTotal,
    extraPercentage: ((extraTotal / (billTotal + extraTotal)) * 100).toFixed(2)
  };
}
```

---

## 🚀 Quick Start Commands

```bash
# Setup database
cd database && ./setup_extra_income.sh

# Start server
npm start

# Test endpoints
curl http://localhost:3000/api/income
curl http://localhost:3000/api/income/summary

# View docs
open http://localhost:3000/api-docs
```

---

## 📚 Documentation Links

- **Quick Start**: `EXTRA_INCOME_QUICKSTART.md`
- **Feature Summary**: `FEATURE_SUMMARY.md`
- **Full API Docs**: `database/EXTRA_INCOME_README.md`
- **Swagger UI**: `http://localhost:3000/api-docs`

---

*Complete API structure for Restaurant Billing App with Extra Income feature*

