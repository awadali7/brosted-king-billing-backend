// routes/reports/itemsReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/items:
 *   get:
 *     summary: Get items performance report
 *     tags: [Reports - Items]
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
 *         description: Items performance report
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

        // Items sold summary
        const itemsSold = await db.query(
            `SELECT 
                bi.item_id,
                bi.item_name,
                bi.item_type,
                SUM(bi.quantity) as total_quantity_sold,
                COALESCE(SUM(bi.total_price), 0) as total_revenue,
                COALESCE(AVG(bi.unit_price), 0) as average_price,
                COUNT(DISTINCT bi.bill_id) as number_of_orders,
                COUNT(DISTINCT DATE(b.created_at)) as days_sold
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY bi.item_id, bi.item_name, bi.item_type
             ORDER BY total_revenue DESC`,
            [startDate, endDate]
        );

        // Get profit info for menu items
        const itemsWithProfit = await db.query(
            `SELECT 
                mi.id,
                mi.name,
                mi.make_price,
                mi.price,
                (mi.price - mi.make_price) as profit_per_unit,
                ROUND(((mi.price - mi.make_price) / mi.make_price * 100)::numeric, 2) as profit_percentage,
                mi.is_available,
                c.name as category_name
             FROM menu_items mi
             LEFT JOIN categories c ON mi.category_id = c.id`,
            []
        );

        // Combine sales data with profit data
        const itemsAnalysis = itemsSold.rows.map((sale) => {
            const profitInfo = itemsWithProfit.rows.find(
                (item) =>
                    item.id === sale.item_id && sale.item_type === "menu_item"
            );

            let profit_per_unit = 0;
            let total_profit = 0;
            let profit_percentage = 0;

            if (profitInfo && sale.item_type === "menu_item") {
                profit_per_unit = parseFloat(profitInfo.profit_per_unit) || 0;
                total_profit =
                    profit_per_unit * parseFloat(sale.total_quantity_sold);
                profit_percentage =
                    parseFloat(profitInfo.profit_percentage) || 0;
            }

            return {
                ...sale,
                profit_per_unit: profit_per_unit,
                total_profit: total_profit,
                profit_percentage: profit_percentage,
                category_name: profitInfo ? profitInfo.category_name : null,
            };
        });

        // Top performers
        const topByRevenue = itemsAnalysis.slice(0, 10);
        const topByQuantity = [...itemsAnalysis]
            .sort((a, b) => b.total_quantity_sold - a.total_quantity_sold)
            .slice(0, 10);
        const topByProfit = [...itemsAnalysis]
            .filter((item) => item.item_type === "menu_item")
            .sort((a, b) => b.total_profit - a.total_profit)
            .slice(0, 10);

        // Low performers (items not sold or sold less)
        const lowPerformers = [...itemsAnalysis]
            .sort((a, b) => a.total_revenue - b.total_revenue)
            .slice(0, 10);

        // Category-wise performance
        const categoryPerformance = await db.query(
            `SELECT 
                c.name as category_name,
                COUNT(DISTINCT bi.item_id) as unique_items,
                SUM(bi.quantity) as total_quantity_sold,
                COALESCE(SUM(bi.total_price), 0) as total_revenue,
                COUNT(DISTINCT bi.bill_id) as number_of_orders
             FROM bill_items bi
             JOIN bills b ON bi.bill_id = b.id
             JOIN menu_items mi ON bi.item_id = mi.id AND bi.item_type = 'menu_item'
             JOIN categories c ON mi.category_id = c.id
             WHERE b.payment_status = 'paid'
               AND DATE(b.created_at) BETWEEN $1 AND $2
             GROUP BY c.name
             ORDER BY total_revenue DESC`,
            [startDate, endDate]
        );

        // Items not sold in period
        const unsoldItems = await db.query(
            `SELECT 
                mi.id,
                mi.name,
                mi.price,
                mi.is_available,
                c.name as category_name
             FROM menu_items mi
             LEFT JOIN categories c ON mi.category_id = c.id
             LEFT JOIN (
                SELECT DISTINCT bi.item_id
                FROM bill_items bi
                JOIN bills b ON bi.bill_id = b.id
                WHERE b.payment_status = 'paid'
                  AND bi.item_type = 'menu_item'
                  AND DATE(b.created_at) BETWEEN $1 AND $2
             ) sold ON mi.id = sold.item_id
             WHERE sold.item_id IS NULL
               AND mi.is_available = true
             ORDER BY mi.name`,
            [startDate, endDate]
        );

        // Calculate summary
        const totalRevenue = itemsAnalysis.reduce(
            (sum, item) => sum + parseFloat(item.total_revenue),
            0
        );
        const totalQuantity = itemsAnalysis.reduce(
            (sum, item) => sum + parseFloat(item.total_quantity_sold),
            0
        );
        const totalProfit = itemsAnalysis.reduce(
            (sum, item) => sum + parseFloat(item.total_profit),
            0
        );

        res.json({
            success: true,
            message: "Items report generated successfully",
            data: {
                period: {
                    start_date: startDate,
                    end_date: endDate,
                },
                summary: {
                    total_items_sold: itemsAnalysis.length,
                    total_quantity_sold: totalQuantity,
                    total_revenue: totalRevenue,
                    total_profit: totalProfit,
                    profit_margin:
                        totalRevenue > 0
                            ? ((totalProfit / totalRevenue) * 100).toFixed(2)
                            : 0,
                },
                top_performers: {
                    by_revenue: topByRevenue,
                    by_quantity: topByQuantity,
                    by_profit: topByProfit,
                },
                low_performers: lowPerformers,
                category_performance: categoryPerformance.rows,
                unsold_items: unsoldItems.rows,
                all_items_analysis: itemsAnalysis,
            },
        });
    } catch (error) {
        console.error("Error generating items report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate items report",
            error: error.message,
        });
    }
});

module.exports = router;
