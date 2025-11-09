// routes/reports/monthlyReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/monthly:
 *   get:
 *     summary: Get comprehensive monthly report
 *     tags: [Reports - Monthly]
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *         description: Year (defaults to current year)
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *         description: Month (1-12, defaults to current month)
 *     responses:
 *       200:
 *         description: Comprehensive monthly report
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const now = new Date();
        const year = parseInt(req.query.year) || now.getFullYear();
        const month = parseInt(req.query.month) || now.getMonth() + 1;

        // Calculate date range
        const startDate = new Date(year, month - 1, 1)
            .toISOString()
            .split("T")[0];
        const endDate = new Date(year, month, 0).toISOString().split("T")[0];

        // Bills summary
        const billsSummary = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN subtotal ELSE 0 END), 0) as total_subtotal,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN tax_amount ELSE 0 END), 0) as total_tax,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN discount_amount ELSE 0 END), 0) as total_discounts,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as average_bill_value,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bills
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Extra income summary - get total first
        const incomeTotalQuery = await db.query(
            `SELECT 
                COALESCE(SUM(amount), 0) as total_income,
                COUNT(*) as total_records
             FROM extra_income
             WHERE date BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Income by source
        const incomeBySource = await db.query(
            `SELECT 
                json_object_agg(source, income_data) as by_source
             FROM (
                SELECT 
                    source,
                    json_build_object(
                        'count', COUNT(*),
                        'total', COALESCE(SUM(amount), 0),
                        'average', COALESCE(AVG(amount), 0)
                    ) as income_data
                FROM extra_income
                WHERE date BETWEEN $1 AND $2
                GROUP BY source
             ) subquery`,
            [startDate, endDate]
        );

        // Combine results
        const incomeSummary = {
            rows: [
                {
                    total_income: incomeTotalQuery.rows[0].total_income,
                    total_records: incomeTotalQuery.rows[0].total_records,
                    by_source: incomeBySource.rows[0]?.by_source || {},
                },
            ],
        };

        // Expenses summary - get total first
        const expensesTotalQuery = await db.query(
            `SELECT 
                COALESCE(SUM(amount), 0) as total_expenses,
                COUNT(*) as total_records
             FROM expenses
             WHERE date BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Expenses by category
        const expensesByCategory = await db.query(
            `SELECT 
                json_object_agg(ec.name, expense_data) as by_category
             FROM (
                SELECT 
                    e.category_id,
                    json_build_object(
                        'count', COUNT(*),
                        'total', COALESCE(SUM(e.amount), 0),
                        'average', COALESCE(AVG(e.amount), 0)
                    ) as expense_data
                FROM expenses e
                WHERE e.date BETWEEN $1 AND $2
                GROUP BY e.category_id
             ) subquery
             JOIN expense_categories ec ON subquery.category_id = ec.id`,
            [startDate, endDate]
        );

        // Combine results
        const expensesSummary = {
            rows: [
                {
                    total_expenses: expensesTotalQuery.rows[0].total_expenses,
                    total_records: expensesTotalQuery.rows[0].total_records,
                    by_category: expensesByCategory.rows[0]?.by_category || {},
                },
            ],
        };

        // Daily breakdown
        const dailyBreakdown = await db.query(
            `SELECT 
                DATE(date_series) as date,
                COALESCE(b.revenue, 0) as bill_revenue,
                COALESCE(i.income, 0) as extra_income,
                COALESCE(e.expenses, 0) as expenses,
                COALESCE(b.revenue, 0) + COALESCE(i.income, 0) - COALESCE(e.expenses, 0) as net_profit
             FROM generate_series($1::date, $2::date, '1 day'::interval) date_series
             LEFT JOIN (
                SELECT DATE(created_at) as date, SUM(total_amount) as revenue
                FROM bills WHERE payment_status = 'paid' AND DATE(created_at) BETWEEN $1 AND $2
                GROUP BY DATE(created_at)
             ) b ON DATE(date_series) = b.date
             LEFT JOIN (
                SELECT date, SUM(amount) as income
                FROM extra_income WHERE date BETWEEN $1 AND $2
                GROUP BY date
             ) i ON DATE(date_series) = i.date
             LEFT JOIN (
                SELECT date, SUM(amount) as expenses
                FROM expenses WHERE date BETWEEN $1 AND $2
                GROUP BY date
             ) e ON DATE(date_series) = e.date
             ORDER BY date`,
            [startDate, endDate]
        );

        // Top items sold
        const topItems = await db.query(
            `SELECT 
                bi.item_name,
                bi.item_type,
                SUM(bi.quantity) as total_quantity,
                COALESCE(SUM(bi.total_price), 0) as total_revenue,
                COUNT(DISTINCT bi.bill_id) as number_of_orders
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY bi.item_name, bi.item_type
             ORDER BY total_revenue DESC
             LIMIT 20`,
            [startDate, endDate]
        );

        // Payment methods breakdown
        const paymentMethods = await db.query(
            `SELECT 
                payment_method,
                COUNT(*) as transaction_count,
                COALESCE(SUM(total_amount), 0) as total_amount
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2
             GROUP BY payment_method
             ORDER BY total_amount DESC`,
            [startDate, endDate]
        );

        // Compare with previous month
        const prevMonth = month === 1 ? 12 : month - 1;
        const prevYear = month === 1 ? year - 1 : year;
        const prevStartDate = new Date(prevYear, prevMonth - 1, 1)
            .toISOString()
            .split("T")[0];
        const prevEndDate = new Date(prevYear, prevMonth, 0)
            .toISOString()
            .split("T")[0];

        const previousMonthSummary = await db.query(
            `SELECT 
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2`,
            [prevStartDate, prevEndDate]
        );

        // Calculate totals and profit
        const billRevenue = parseFloat(billsSummary.rows[0].total_revenue) || 0;
        const extraIncome = parseFloat(incomeSummary.rows[0].total_income) || 0;
        const totalExpenses =
            parseFloat(expensesSummary.rows[0].total_expenses) || 0;
        const totalIncome = billRevenue + extraIncome;
        const netProfit = totalIncome - totalExpenses;
        const prevRevenue =
            parseFloat(previousMonthSummary.rows[0].revenue) || 0;
        const revenueGrowth =
            prevRevenue > 0
                ? (((billRevenue - prevRevenue) / prevRevenue) * 100).toFixed(2)
                : 0;

        res.json({
            success: true,
            message: "Monthly report generated successfully",
            data: {
                period: {
                    year: year,
                    month: month,
                    start_date: startDate,
                    end_date: endDate,
                },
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
                    growth: {
                        previous_month_revenue: prevRevenue,
                        revenue_growth_percentage: revenueGrowth,
                    },
                },
                income_by_source: incomeSummary.rows[0].by_source || {},
                expenses_by_category: expensesSummary.rows[0].by_category || {},
                daily_breakdown: dailyBreakdown.rows,
                top_selling_items: topItems.rows,
                payment_methods_breakdown: paymentMethods.rows,
            },
        });
    } catch (error) {
        console.error("Error generating monthly report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate monthly report",
            error: error.message,
        });
    }
});

module.exports = router;
