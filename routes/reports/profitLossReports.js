// routes/reports/profitLossReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/profit-loss:
 *   get:
 *     summary: Get profit and loss statement
 *     tags: [Reports - Profit & Loss]
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for report
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for report
 *     responses:
 *       200:
 *         description: Comprehensive profit and loss statement
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        // Default to current month if no dates provided
        let startDate = start_date;
        let endDate = end_date;

        if (!startDate || !endDate) {
            const now = new Date();
            startDate = new Date(now.getFullYear(), now.getMonth(), 1)
                .toISOString()
                .split("T")[0];
            endDate = now.toISOString().split("T")[0];
        }

        // === REVENUE SECTION ===

        // Bills revenue
        const billsRevenue = await db.query(
            `SELECT 
                COALESCE(SUM(total_amount), 0) as total_revenue,
                COALESCE(SUM(subtotal), 0) as subtotal,
                COALESCE(SUM(tax_amount), 0) as tax_collected,
                COALESCE(SUM(discount_amount), 0) as discounts_given,
                COUNT(*) as total_bills
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Extra income by source
        const extraIncome = await db.query(
            `SELECT 
                source,
                COALESCE(SUM(amount), 0) as amount,
                COUNT(*) as count
             FROM extra_income
             WHERE date BETWEEN $1 AND $2
             GROUP BY source
             ORDER BY amount DESC`,
            [startDate, endDate]
        );

        const totalExtraIncome = extraIncome.rows.reduce(
            (sum, item) => sum + parseFloat(item.amount),
            0
        );

        // === COST OF GOODS SOLD (COGS) ===
        const cogs = await db.query(
            `SELECT 
                bi.item_id,
                bi.item_name,
                SUM(bi.quantity) as quantity_sold,
                COALESCE(SUM(CASE 
                    WHEN bi.item_type = 'menu_item' 
                    THEN bi.quantity * mi.make_price 
                    ELSE 0 
                END), 0) as total_cost
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             LEFT JOIN menu_items mi ON bi.item_id = mi.id AND bi.item_type = 'menu_item'
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY bi.item_id, bi.item_name`,
            [startDate, endDate]
        );

        const totalCOGS = cogs.rows.reduce(
            (sum, item) => sum + parseFloat(item.total_cost),
            0
        );

        // === OPERATING EXPENSES ===
        const operatingExpenses = await db.query(
            `SELECT 
                ec.name as category,
                ec.color,
                ec.icon,
                COALESCE(SUM(e.amount), 0) as total_amount,
                COUNT(e.id) as count,
                COALESCE(AVG(e.amount), 0) as average_amount
             FROM expenses e
             JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.date BETWEEN $1 AND $2
             GROUP BY ec.id, ec.name, ec.color, ec.icon
             ORDER BY total_amount DESC`,
            [startDate, endDate]
        );

        const totalOperatingExpenses = operatingExpenses.rows.reduce(
            (sum, item) => sum + parseFloat(item.total_amount),
            0
        );

        // === CALCULATIONS ===
        const billRevenue = parseFloat(billsRevenue.rows[0].total_revenue) || 0;
        const totalRevenue = billRevenue + totalExtraIncome;
        const grossProfit = billRevenue - totalCOGS;
        const grossProfitMargin =
            billRevenue > 0
                ? ((grossProfit / billRevenue) * 100).toFixed(2)
                : 0;

        const netProfitBeforeTax =
            grossProfit + totalExtraIncome - totalOperatingExpenses;
        const netProfit = netProfitBeforeTax; // Assuming tax is already collected
        const netProfitMargin =
            totalRevenue > 0
                ? ((netProfit / totalRevenue) * 100).toFixed(2)
                : 0;

        // === COMPARATIVE ANALYSIS ===
        // Compare with previous period
        const days = Math.ceil(
            (new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)
        );
        const prevEndDate = new Date(startDate);
        prevEndDate.setDate(prevEndDate.getDate() - 1);
        const prevStartDate = new Date(prevEndDate);
        prevStartDate.setDate(prevStartDate.getDate() - days);

        const prevBillsRevenue = await db.query(
            `SELECT COALESCE(SUM(total_amount), 0) as revenue
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2`,
            [
                prevStartDate.toISOString().split("T")[0],
                prevEndDate.toISOString().split("T")[0],
            ]
        );

        const prevRevenue = parseFloat(prevBillsRevenue.rows[0].revenue) || 0;
        const revenueGrowth =
            prevRevenue > 0
                ? (((billRevenue - prevRevenue) / prevRevenue) * 100).toFixed(2)
                : 0;

        // === EXPENSE RATIOS ===
        const expenseRatios = {
            cogs_percentage:
                billRevenue > 0
                    ? ((totalCOGS / billRevenue) * 100).toFixed(2)
                    : 0,
            operating_expenses_percentage:
                totalRevenue > 0
                    ? ((totalOperatingExpenses / totalRevenue) * 100).toFixed(2)
                    : 0,
            total_expenses_percentage:
                totalRevenue > 0
                    ? (
                          ((totalCOGS + totalOperatingExpenses) /
                              totalRevenue) *
                          100
                      ).toFixed(2)
                    : 0,
        };

        // === BREAKEVEN ANALYSIS ===
        const dailyOperatingExpenses = totalOperatingExpenses / days;
        const averageBillValue =
            billsRevenue.rows[0].total_bills > 0
                ? billRevenue / billsRevenue.rows[0].total_bills
                : 0;
        const averageProfit =
            averageBillValue > 0
                ? grossProfit / billsRevenue.rows[0].total_bills
                : 0;
        const breakEvenBillsPerDay =
            averageProfit > 0
                ? Math.ceil(dailyOperatingExpenses / averageProfit)
                : 0;

        res.json({
            success: true,
            message: "Profit & Loss statement generated successfully",
            data: {
                period: {
                    start_date: startDate,
                    end_date: endDate,
                    days: days,
                },
                revenue: {
                    bills: {
                        total: billRevenue,
                        subtotal: parseFloat(billsRevenue.rows[0].subtotal),
                        tax_collected: parseFloat(
                            billsRevenue.rows[0].tax_collected
                        ),
                        discounts_given: parseFloat(
                            billsRevenue.rows[0].discounts_given
                        ),
                        count: billsRevenue.rows[0].total_bills,
                    },
                    extra_income: {
                        total: totalExtraIncome,
                        by_source: extraIncome.rows,
                    },
                    total_revenue: totalRevenue,
                },
                costs: {
                    cost_of_goods_sold: {
                        total: totalCOGS,
                        percentage_of_revenue: expenseRatios.cogs_percentage,
                        items_breakdown: cogs.rows,
                    },
                    operating_expenses: {
                        total: totalOperatingExpenses,
                        percentage_of_revenue:
                            expenseRatios.operating_expenses_percentage,
                        by_category: operatingExpenses.rows,
                    },
                    total_expenses: totalCOGS + totalOperatingExpenses,
                    total_expenses_percentage:
                        expenseRatios.total_expenses_percentage,
                },
                profit: {
                    gross_profit: grossProfit,
                    gross_profit_margin: grossProfitMargin,
                    net_profit_before_tax: netProfitBeforeTax,
                    net_profit: netProfit,
                    net_profit_margin: netProfitMargin,
                },
                comparison: {
                    previous_period_revenue: prevRevenue,
                    revenue_growth_percentage: revenueGrowth,
                    revenue_change: billRevenue - prevRevenue,
                },
                analysis: {
                    breakeven: {
                        daily_operating_expenses:
                            dailyOperatingExpenses.toFixed(2),
                        average_bill_value: averageProfit.toFixed(2),
                        breakeven_bills_per_day: breakEvenBillsPerDay,
                        breakeven_monthly_bills: breakEvenBillsPerDay * 30,
                    },
                    averages: {
                        daily_revenue: (totalRevenue / days).toFixed(2),
                        daily_expenses: (
                            (totalCOGS + totalOperatingExpenses) /
                            days
                        ).toFixed(2),
                        daily_profit: (netProfit / days).toFixed(2),
                    },
                },
            },
        });
    } catch (error) {
        console.error("Error generating profit & loss report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate profit & loss report",
            error: error.message,
        });
    }
});

module.exports = router;
