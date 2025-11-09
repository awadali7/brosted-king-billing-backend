// routes/reportsRoutes.js
const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../middleware/auth");

// Import all report route modules
const salesReports = require("./reports/salesReports");
const dailyReports = require("./reports/dailyReports");
const monthlyReports = require("./reports/monthlyReports");
const itemsReports = require("./reports/itemsReports");
const profitLossReports = require("./reports/profitLossReports");
const gstReports = require("./reports/gstReports");
/**
 * @swagger
 * tags:
 *   - name: Reports - Sales
 *     description: Sales reports and analytics
 *   - name: Reports - Daily
 *     description: Daily operations reports
 *   - name: Reports - Monthly
 *     description: Monthly comprehensive reports
 *   - name: Reports - Items
 *     description: Menu items performance reports
 *   - name: Reports - Profit & Loss
 *     description: Profit and loss statements
 *   - name: Reports - GST
 *     description: GST/Tax reports
 */

/**
 * @swagger
 * /api/reports:
 *   get:
 *     summary: Get available report types
 *     tags: [Reports]
 *     responses:
 *       200:
 *         description: List of available report endpoints
 */
router.get("/", authenticateToken, (req, res) => {
    res.json({
        success: true,
        message: "Reports API - Available report types",
        data: {
            available_reports: [
                {
                    name: "Sales Report",
                    endpoint: "/api/reports/sales",
                    description:
                        "Comprehensive sales analysis with top items, payment methods, and trends",
                    parameters:
                        "start_date, end_date (optional, defaults to current month)",
                },
                {
                    name: "Daily Report",
                    endpoint: "/api/reports/daily",
                    description:
                        "Complete daily operations including revenue, expenses, and profit",
                    parameters: "date (optional, defaults to today)",
                },
                {
                    name: "Monthly Report",
                    endpoint: "/api/reports/monthly",
                    description:
                        "Monthly summary with trends, comparisons, and daily breakdown",
                    parameters:
                        "year, month (optional, defaults to current month)",
                },
                {
                    name: "Items Performance Report",
                    endpoint: "/api/reports/items",
                    description:
                        "Menu items analysis, top performers, and profit tracking",
                    parameters:
                        "start_date, end_date (optional, defaults to current month)",
                },
                {
                    name: "Profit & Loss Statement",
                    endpoint: "/api/reports/profit-loss",
                    description:
                        "Complete P&L with COGS, operating expenses, and breakeven analysis",
                    parameters:
                        "start_date, end_date (optional, defaults to current month)",
                },
                {
                    name: "GST/Tax Report",
                    endpoint: "/api/reports/gst",
                    description:
                        "Tax collection summary, compliance data, and projections",
                    parameters:
                        "start_date, end_date (optional, defaults to current month)",
                },
            ],
            tips: [
                "All reports default to current month if no dates provided",
                "Use YYYY-MM-DD format for dates",
                "Daily report uses single 'date' parameter",
                "Monthly report uses 'year' and 'month' parameters",
                "Other reports use 'start_date' and 'end_date'",
            ],
        },
    });
});

// Register sub-routes
router.use("/sales", salesReports);
router.use("/daily", dailyReports);
router.use("/monthly", monthlyReports);
router.use("/items", itemsReports);
router.use("/profit-loss", profitLossReports);
router.use("/gst", gstReports);

module.exports = router;
