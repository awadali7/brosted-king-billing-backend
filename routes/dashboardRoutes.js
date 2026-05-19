// routes/dashboardRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * /api/dashboard:
 *   get:
 *     summary: Get comprehensive dashboard statistics
 *     tags: [Dashboard]
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date for dashboard (defaults to today)
 *     responses:
 *       200:
 *         description: Dashboard statistics with all key metrics
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { date } = req.query;
        const today = date || new Date().toISOString().split("T")[0];

        // Get first day of current month
        const now = new Date();
        const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
            .toISOString()
            .split("T")[0];
        const currentDate = now.toISOString().split("T")[0];

        // === TODAY'S STATS ===
        const todayBills = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bills,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as avg_bill
             FROM bills
             WHERE DATE(created_at) = $1`,
            [today]
        );

        const todayIncome = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total
             FROM extra_income
             WHERE date = $1`,
            [today]
        );

        const todayExpenses = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total
             FROM expenses
             WHERE date = $1`,
            [today]
        );

        const todayRevenue = parseFloat(todayBills.rows[0].revenue) || 0;
        const todayExtraIncome = parseFloat(todayIncome.rows[0].total) || 0;
        const todayTotalIncome = todayRevenue + todayExtraIncome;
        const todayTotalExpenses = parseFloat(todayExpenses.rows[0].total) || 0;
        const todayProfit = todayTotalIncome - todayTotalExpenses;

        // === THIS MONTH'S STATS ===
        const monthBills = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2`,
            [firstDayOfMonth, currentDate]
        );

        const monthIncome = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total
             FROM extra_income
             WHERE date BETWEEN $1 AND $2`,
            [firstDayOfMonth, currentDate]
        );

        const monthExpenses = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total
             FROM expenses
             WHERE date BETWEEN $1 AND $2`,
            [firstDayOfMonth, currentDate]
        );

        const monthRevenue = parseFloat(monthBills.rows[0].revenue) || 0;
        const monthExtraIncome = parseFloat(monthIncome.rows[0].total) || 0;
        const monthTotalIncome = monthRevenue + monthExtraIncome;
        const monthTotalExpenses = parseFloat(monthExpenses.rows[0].total) || 0;
        const monthProfit = monthTotalIncome - monthTotalExpenses;

        // === TOP SELLING ITEMS (Last 7 days) ===
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const sevenDaysAgoStr = sevenDaysAgo.toISOString().split("T")[0];

        const topItems = await db.query(
            `SELECT 
                bi.item_name,
                SUM(bi.quantity) as quantity_sold,
                COALESCE(SUM(bi.total_price), 0) as revenue
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY bi.item_name
             ORDER BY quantity_sold DESC
             LIMIT 5`,
            [sevenDaysAgoStr, currentDate]
        );

        // === RECENT BILLS (Last 10) ===
        const recentBills = await db.query(
            `SELECT 
                id,
                bill_number,
                customer_name,
                total_amount,
                payment_status,
                payment_method,
                created_at
             FROM bills
             ORDER BY created_at DESC
             LIMIT 10`
        );

        // === PAYMENT METHOD BREAKDOWN (Today) ===
        // Split bills contribute their sub-amounts into cash/upi/card/other buckets
        const paymentMethods = await db.query(
            `SELECT payment_method, SUM(cnt)::int AS count, SUM(amount) AS total
             FROM (
               -- Regular (non-split) bills
               SELECT payment_method, COUNT(*) AS cnt, SUM(total_amount) AS amount
               FROM bills
               WHERE payment_status = 'paid' AND DATE(created_at) = $1 AND payment_method != 'split'
               GROUP BY payment_method
               UNION ALL
               -- Split bills: cash portion
               SELECT 'cash', 0, COALESCE(SUM(split_cash_amount), 0)
               FROM bills WHERE payment_status = 'paid' AND DATE(created_at) = $1 AND payment_method = 'split'
               UNION ALL
               -- Split bills: upi portion
               SELECT 'upi', 0, COALESCE(SUM(split_upi_amount), 0)
               FROM bills WHERE payment_status = 'paid' AND DATE(created_at) = $1 AND payment_method = 'split'
               UNION ALL
               -- Split bills: card portion
               SELECT 'card', 0, COALESCE(SUM(split_card_amount), 0)
               FROM bills WHERE payment_status = 'paid' AND DATE(created_at) = $1 AND payment_method = 'split'
               UNION ALL
               -- Split bills: other portion
               SELECT 'other', 0, COALESCE(SUM(split_other_amount), 0)
               FROM bills WHERE payment_status = 'paid' AND DATE(created_at) = $1 AND payment_method = 'split'
             ) combined
             GROUP BY payment_method
             HAVING SUM(amount) > 0
             ORDER BY total DESC`,
            [today]
        );

        // === HOURLY TREND (Today) ===
        const hourlyTrend = await db.query(
            `SELECT 
                EXTRACT(HOUR FROM created_at) as hour,
                COUNT(*) as bills_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue
             FROM bills
             WHERE DATE(created_at) = $1
             GROUP BY EXTRACT(HOUR FROM created_at)
             ORDER BY hour`,
            [today]
        );

        // === EXPENSE BREAKDOWN (This Month) ===
        const expensesByCategory = await db.query(
            `SELECT 
                ec.name as category,
                ec.color,
                COALESCE(SUM(e.amount), 0) as total,
                COUNT(e.id) as count
             FROM expenses e
             JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.date BETWEEN $1 AND $2
             GROUP BY ec.id, ec.name, ec.color
             ORDER BY total DESC
             LIMIT 5`,
            [firstDayOfMonth, currentDate]
        );

        // === ALERTS & NOTIFICATIONS ===
        const alerts = [];

        // Check for low stock or unavailable items (if you have inventory)
        const unavailableItems = await db.query(
            `SELECT COUNT(*) as count
             FROM menu_items
             WHERE is_available = false`
        );
        if (parseInt(unavailableItems.rows[0].count) > 0) {
            alerts.push({
                type: "warning",
                message: `${unavailableItems.rows[0].count} items marked as unavailable`,
                action: "Review menu items",
            });
        }

        // Check for pending bills
        const pendingBillsCount = parseInt(todayBills.rows[0].pending_bills);
        if (pendingBillsCount > 0) {
            alerts.push({
                type: "info",
                message: `${pendingBillsCount} pending bills today`,
                action: "Review pending payments",
            });
        }

        // Check if today's profit is negative
        if (todayProfit < 0) {
            alerts.push({
                type: "danger",
                message: `Negative profit today: ₹${Math.abs(
                    todayProfit
                ).toFixed(2)}`,
                action: "Review expenses",
            });
        }

        // === LAST 7 DAYS TREND ===
        const last7Days = await db.query(
            `SELECT 
                DATE(created_at) as date,
                COUNT(*) as bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2
             GROUP BY DATE(created_at)
             ORDER BY date`,
            [sevenDaysAgoStr, currentDate]
        );

        // === QUICK STATS ===
        const totalItems = await db.query(
            `SELECT COUNT(*) as count FROM menu_items WHERE is_available = true`
        );

        const totalCategories = await db.query(
            `SELECT COUNT(*) as count FROM categories`
        );

        const totalCustomers = await db.query(
            `SELECT COUNT(DISTINCT customer_name) as count 
             FROM bills 
             WHERE customer_name IS NOT NULL AND customer_name != ''`
        );

        res.json({
            success: true,
            message: "Dashboard statistics retrieved successfully",
            data: {
                date: today,
                today: {
                    revenue: todayRevenue,
                    extra_income: todayExtraIncome,
                    total_income: todayTotalIncome,
                    expenses: todayTotalExpenses,
                    profit: todayProfit,
                    profit_margin:
                        todayTotalIncome > 0
                            ? ((todayProfit / todayTotalIncome) * 100).toFixed(
                                  2
                              )
                            : 0,
                    bills: {
                        total: parseInt(todayBills.rows[0].total_bills),
                        paid: parseInt(todayBills.rows[0].paid_bills),
                        pending: parseInt(todayBills.rows[0].pending_bills),
                        average: parseFloat(todayBills.rows[0].avg_bill),
                    },
                },
                this_month: {
                    revenue: monthRevenue,
                    extra_income: monthExtraIncome,
                    total_income: monthTotalIncome,
                    expenses: monthTotalExpenses,
                    profit: monthProfit,
                    profit_margin:
                        monthTotalIncome > 0
                            ? ((monthProfit / monthTotalIncome) * 100).toFixed(
                                  2
                              )
                            : 0,
                    bills: {
                        total: parseInt(monthBills.rows[0].total_bills),
                        paid: parseInt(monthBills.rows[0].paid_bills),
                    },
                },
                top_selling_items: topItems.rows,
                recent_bills: recentBills.rows,
                payment_methods_today: paymentMethods.rows,
                hourly_trend_today: hourlyTrend.rows,
                top_expenses_this_month: expensesByCategory.rows,
                last_7_days_trend: last7Days.rows,
                quick_stats: {
                    total_menu_items: parseInt(totalItems.rows[0].count),
                    total_categories: parseInt(totalCategories.rows[0].count),
                    total_customers: parseInt(totalCustomers.rows[0].count),
                },
                alerts: alerts,
            },
        });
    } catch (error) {
        console.error("Error fetching dashboard statistics:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard statistics",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/dashboard/summary:
 *   get:
 *     summary: Get quick dashboard summary (lightweight)
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Quick summary for dashboard widgets
 *       500:
 *         description: Server error
 */
router.get("/summary", async (req, res) => {
    try {
        const today = new Date().toISOString().split("T")[0];

        // Quick summary - just today's key metrics
        const todayStats = await db.query(
            `SELECT 
                COUNT(*) as bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as avg_bill
             FROM bills
             WHERE DATE(created_at) = $1`,
            [today]
        );

        const todayIncome = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM extra_income WHERE date = $1`,
            [today]
        );

        const todayExpenses = await db.query(
            `SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE date = $1`,
            [today]
        );

        const revenue = parseFloat(todayStats.rows[0].revenue);
        const extraIncome = parseFloat(todayIncome.rows[0].total);
        const expenses = parseFloat(todayExpenses.rows[0].total);
        const totalIncome = revenue + extraIncome;
        const profit = totalIncome - expenses;

        res.json({
            success: true,
            message: "Dashboard summary retrieved successfully",
            data: {
                today: {
                    revenue: revenue,
                    extra_income: extraIncome,
                    total_income: totalIncome,
                    expenses: expenses,
                    profit: profit,
                    bills: parseInt(todayStats.rows[0].bills),
                    average_bill: parseFloat(todayStats.rows[0].avg_bill),
                },
            },
        });
    } catch (error) {
        console.error("Error fetching dashboard summary:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch dashboard summary",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/dashboard/comparison:
 *   get:
 *     summary: Get comparative statistics (today vs yesterday, this month vs last month)
 *     tags: [Dashboard]
 *     responses:
 *       200:
 *         description: Comparative statistics with growth percentages
 *       500:
 *         description: Server error
 */
router.get("/comparison", async (req, res) => {
    try {
        const today = new Date().toISOString().split("T")[0];
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split("T")[0];

        // Today vs Yesterday
        const todayRevenue = await db.query(
            `SELECT COALESCE(SUM(total_amount), 0) as revenue
             FROM bills
             WHERE payment_status = 'paid' AND DATE(created_at) = $1`,
            [today]
        );

        const yesterdayRevenue = await db.query(
            `SELECT COALESCE(SUM(total_amount), 0) as revenue
             FROM bills
             WHERE payment_status = 'paid' AND DATE(created_at) = $1`,
            [yesterdayStr]
        );

        const todayRev = parseFloat(todayRevenue.rows[0].revenue);
        const yesterdayRev = parseFloat(yesterdayRevenue.rows[0].revenue);
        const dailyGrowth =
            yesterdayRev > 0
                ? (((todayRev - yesterdayRev) / yesterdayRev) * 100).toFixed(2)
                : 0;

        // This Month vs Last Month
        const now = new Date();
        const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1)
            .toISOString()
            .split("T")[0];
        const lastMonthStart = new Date(
            now.getFullYear(),
            now.getMonth() - 1,
            1
        )
            .toISOString()
            .split("T")[0];
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0)
            .toISOString()
            .split("T")[0];

        const thisMonthRevenue = await db.query(
            `SELECT COALESCE(SUM(total_amount), 0) as revenue
             FROM bills
             WHERE payment_status = 'paid' 
               AND DATE(created_at) BETWEEN $1 AND $2`,
            [thisMonthStart, today]
        );

        const lastMonthRevenue = await db.query(
            `SELECT COALESCE(SUM(total_amount), 0) as revenue
             FROM bills
             WHERE payment_status = 'paid' 
               AND DATE(created_at) BETWEEN $1 AND $2`,
            [lastMonthStart, lastMonthEnd]
        );

        const thisMonthRev = parseFloat(thisMonthRevenue.rows[0].revenue);
        const lastMonthRev = parseFloat(lastMonthRevenue.rows[0].revenue);
        const monthlyGrowth =
            lastMonthRev > 0
                ? (
                      ((thisMonthRev - lastMonthRev) / lastMonthRev) *
                      100
                  ).toFixed(2)
                : 0;

        res.json({
            success: true,
            message: "Comparison statistics retrieved successfully",
            data: {
                daily: {
                    today: todayRev,
                    yesterday: yesterdayRev,
                    change: todayRev - yesterdayRev,
                    growth_percentage: dailyGrowth,
                },
                monthly: {
                    this_month: thisMonthRev,
                    last_month: lastMonthRev,
                    change: thisMonthRev - lastMonthRev,
                    growth_percentage: monthlyGrowth,
                },
            },
        });
    } catch (error) {
        console.error("Error fetching comparison statistics:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch comparison statistics",
            error: error.message,
        });
    }
});

module.exports = router;
