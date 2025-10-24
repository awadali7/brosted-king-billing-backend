# Reports System - Quick Start Guide

## ⚡ 30-Second Start

```bash
# Reports work immediately - no setup needed!
npm start

# Test it
curl http://localhost:3000/api/reports
```

**That's it! All reports are ready to use!** 🎉

---

## 📊 Available Reports

| Report | Endpoint | What It Shows |
|--------|----------|---------------|
| **Sales** | `/api/reports/sales` | Sales analysis, top items, payment methods |
| **Daily** | `/api/reports/daily` | Today's operations, profit, items sold |
| **Monthly** | `/api/reports/monthly` | Monthly summary with trends & comparisons |
| **Items** | `/api/reports/items` | Menu performance, top sellers, profits |
| **Profit & Loss** | `/api/reports/profit-loss` | Complete P&L with breakeven analysis |
| **GST/Tax** | `/api/reports/gst` | Tax collection, compliance, projections |

---

## 🚀 Quick Examples

### Get Today's Report
```bash
curl http://localhost:3000/api/reports/daily
```

### Get This Month's Sales
```bash
curl http://localhost:3000/api/reports/sales
```

### Get Profit & Loss
```bash
curl http://localhost:3000/api/reports/profit-loss
```

### Custom Date Range
```bash
curl "http://localhost:3000/api/reports/sales?start_date=2025-10-01&end_date=2025-10-31"
```

### Specific Month
```bash
curl "http://localhost:3000/api/reports/monthly?year=2025&month=10"
```

---

## 💡 Date Parameters

| Report | Parameters | Default |
|--------|------------|---------|
| Sales | `start_date`, `end_date` | Current month |
| Daily | `date` | Today |
| Monthly | `year`, `month` | Current month |
| Items | `start_date`, `end_date` | Current month |
| Profit & Loss | `start_date`, `end_date` | Current month |
| GST | `start_date`, `end_date` | Current month |

---

## 📈 What Each Report Includes

### 📊 Sales Report
- Total revenue & bills
- Payment methods breakdown
- Top 10 selling items
- Daily & hourly trends

### 📅 Daily Report
- Bills + Extra income
- All expenses
- Net profit calculation
- Items sold
- Hourly breakdown

### 📆 Monthly Report
- Complete monthly summary
- Income & expenses breakdown
- Daily trends for whole month
- Top 20 items
- Growth comparison

### 🍽️ Items Report
- Every item's performance
- Top performers (revenue, quantity, profit)
- Low performers
- Category performance
- Unsold items

### 💰 Profit & Loss
- Revenue breakdown
- Cost of Goods Sold
- Operating expenses
- Gross & Net profit
- Break-even analysis
- Comparative analysis

### 🧾 GST/Tax Report
- Total tax collected
- Tax by rate & payment method
- Daily tax collection
- Detailed bills for compliance
- Tax projections

---

## 🎨 Use in Frontend

```javascript
// Get today's summary
const today = new Date().toISOString().split('T')[0];
const response = await fetch(`/api/reports/daily?date=${today}`);
const data = await response.json();

console.log('Today\'s Profit:', data.data.summary.profit.net_profit);
```

```javascript
// Get top selling items
const response = await fetch('/api/reports/items');
const data = await response.json();
const topItems = data.data.top_performers.by_revenue.slice(0, 5);
```

---

## 📱 Testing

### Swagger UI
Visit: `http://localhost:3000/api-docs`
Find: "Reports" sections

### Browser
```
http://localhost:3000/api/reports
http://localhost:3000/api/reports/daily
http://localhost:3000/api/reports/sales
```

---

## ✅ No Setup Required!

- ✅ No database changes needed
- ✅ Uses existing bills, income, expenses
- ✅ Works immediately
- ✅ Smart defaults (current month/today)
- ✅ All calculations automatic

---

## 🎯 Common Use Cases

### Morning Routine
```bash
# Check yesterday's performance
YESTERDAY=$(date -d "yesterday" +%Y-%m-%d)
curl "http://localhost:3000/api/reports/daily?date=$YESTERDAY"
```

### Monthly Review
```bash
# Get this month's report
curl http://localhost:3000/api/reports/monthly
```

### Menu Planning
```bash
# See what's selling
curl http://localhost:3000/api/reports/items
```

### Tax Filing
```bash
# Get tax data for October
curl "http://localhost:3000/api/reports/gst?start_date=2025-10-01&end_date=2025-10-31"
```

---

## 📚 More Info

- **Complete Guide**: `REPORTS_COMPLETE.md`
- **API Docs**: `http://localhost:3000/api-docs`
- **All Docs**: Check markdown files in root directory

---

**You're ready to generate powerful business insights! 🎉**

