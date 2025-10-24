// routes/reports/salesReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/sales:
 *   get:
 *     summary: Get comprehensive sales report
 *     tags: [Reports - Sales]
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
 *         description: Sales report with detailed breakdown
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

        // Bills summary
        const billsSummary = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN total_amount ELSE 0 END), 0) as pending_amount,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelled_bills,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as average_bill_value,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN subtotal ELSE 0 END), 0) as total_subtotal,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN tax_amount ELSE 0 END), 0) as total_tax_collected,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN discount_amount ELSE 0 END), 0) as total_discounts_given
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Sales by payment method
        const byPaymentMethod = await db.query(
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

        // Top selling items
        const topItems = await db.query(
            `SELECT 
                bi.item_name,
                bi.item_type,
                SUM(bi.quantity) as total_quantity_sold,
                COALESCE(SUM(bi.total_price), 0) as total_revenue,
                COUNT(DISTINCT bi.bill_id) as number_of_orders,
                COALESCE(AVG(bi.unit_price), 0) as average_price
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY bi.item_name, bi.item_type
             ORDER BY total_revenue DESC
             LIMIT 10`,
            [startDate, endDate]
        );

        // Daily sales trend
        const dailySales = await db.query(
            `SELECT 
                DATE(created_at) as date,
                COUNT(*) as bills_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as revenue
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2
             GROUP BY DATE(created_at)
             ORDER BY date`,
            [startDate, endDate]
        );

        // Hourly sales pattern (for the period)
        const hourlySales = await db.query(
            `SELECT 
                EXTRACT(HOUR FROM created_at) as hour,
                COUNT(*) as transaction_count,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue
             FROM bills
             WHERE DATE(created_at) BETWEEN $1 AND $2
             GROUP BY EXTRACT(HOUR FROM created_at)
             ORDER BY hour`,
            [startDate, endDate]
        );

        res.json({
            success: true,
            message: "Sales report generated successfully",
            data: {
                period: {
                    start_date: startDate,
                    end_date: endDate,
                },
                summary: billsSummary.rows[0],
                by_payment_method: byPaymentMethod.rows,
                top_selling_items: topItems.rows,
                daily_trend: dailySales.rows,
                hourly_pattern: hourlySales.rows,
            },
        });
    } catch (error) {
        console.error("Error generating sales report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate sales report",
            error: error.message,
        });
    }
});

module.exports = router;
