// routes/reports/dailyReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/daily:
 *   get:
 *     summary: Get daily operations report
 *     tags: [Reports - Daily]
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date for report (defaults to today)
 *     responses:
 *       200:
 *         description: Comprehensive daily report
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const { date } = req.query;
        const reportDate = date || new Date().toISOString().split("T")[0];

        // Bills for the day
        const billsSummary = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN subtotal ELSE 0 END), 0) as subtotal,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN tax_amount ELSE 0 END), 0) as tax_collected,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN discount_amount ELSE 0 END), 0) as discounts,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as average_bill,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bills
             FROM bills
             WHERE DATE(created_at) = $1`,
            [reportDate]
        );

        // Extra income for the day
        const incomeSummary = await db.query(
            `SELECT 
                COUNT(*) as total_records,
                COALESCE(SUM(amount), 0) as total_income,
                json_agg(json_build_object(
                    'source', source,
                    'amount', amount,
                    'description', description
                ) ORDER BY amount DESC) as income_details
             FROM extra_income
             WHERE date = $1`,
            [reportDate]
        );

        // Expenses for the day
        const expensesSummary = await db.query(
            `SELECT 
                COUNT(*) as total_records,
                COALESCE(SUM(e.amount), 0) as total_expenses,
                json_agg(json_build_object(
                    'category', ec.name,
                    'amount', e.amount,
                    'description', e.description,
                    'vendor', e.vendor_name
                ) ORDER BY e.amount DESC) as expense_details
             FROM expenses e
             LEFT JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.date = $1`,
            [reportDate]
        );

        // Items sold today
        const itemsSold = await db.query(
            `SELECT 
                bi.item_name,
                bi.item_type,
                SUM(bi.quantity) as quantity_sold,
                COALESCE(SUM(bi.total_price), 0) as revenue
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) = $1
             GROUP BY bi.item_name, bi.item_type
             ORDER BY quantity_sold DESC
             LIMIT 20`,
            [reportDate]
        );

        // Hourly breakdown
        const hourlyBreakdown = await db.query(
            `SELECT 
                EXTRACT(HOUR FROM created_at) as hour,
                COUNT(*) as bills_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue
             FROM bills
             WHERE DATE(created_at) = $1
             GROUP BY EXTRACT(HOUR FROM created_at)
             ORDER BY hour`,
            [reportDate]
        );

        // Calculate profit
        const billRevenue = parseFloat(billsSummary.rows[0].revenue) || 0;
        const extraIncome = parseFloat(incomeSummary.rows[0].total_income) || 0;
        const totalExpenses =
            parseFloat(expensesSummary.rows[0].total_expenses) || 0;
        const totalIncome = billRevenue + extraIncome;
        const netProfit = totalIncome - totalExpenses;

        res.json({
            success: true,
            message: "Daily report generated successfully",
            data: {
                date: reportDate,
                summary: {
                    bills: billsSummary.rows[0],
                    income: {
                        from_bills: billRevenue,
                        extra_income: extraIncome,
                        total_income: totalIncome,
                    },
                    expenses: {
                        total_expenses: totalExpenses,
                        records_count: expensesSummary.rows[0].total_records,
                    },
                    profit: {
                        net_profit: netProfit,
                        profit_margin:
                            totalIncome > 0
                                ? ((netProfit / totalIncome) * 100).toFixed(2)
                                : 0,
                    },
                },
                extra_income_details:
                    incomeSummary.rows[0].income_details || [],
                expense_details: expensesSummary.rows[0].expense_details || [],
                items_sold: itemsSold.rows,
                hourly_breakdown: hourlyBreakdown.rows,
            },
        });
    } catch (error) {
        console.error("Error generating daily report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate daily report",
            error: error.message,
        });
    }
});

module.exports = router;
