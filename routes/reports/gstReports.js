// routes/reports/gstReports.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");

/**
 * @swagger
 * /api/reports/gst:
 *   get:
 *     summary: Get GST/Tax report
 *     tags: [Reports - GST]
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
 *         description: GST/Tax report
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

        // Tax collected summary
        const taxSummary = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(subtotal), 0) as total_taxable_amount,
                COALESCE(SUM(tax_amount), 0) as total_tax_collected,
                COALESCE(AVG(tax_percentage), 0) as average_tax_rate,
                COALESCE(SUM(discount_amount), 0) as total_discounts,
                COALESCE(SUM(total_amount), 0) as total_with_tax
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2`,
            [startDate, endDate]
        );

        // Tax breakdown by percentage
        const taxByRate = await db.query(
            `SELECT 
                tax_percentage,
                COUNT(*) as bill_count,
                COALESCE(SUM(subtotal), 0) as taxable_amount,
                COALESCE(SUM(tax_amount), 0) as tax_collected,
                COALESCE(SUM(total_amount), 0) as total_amount
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2
             GROUP BY tax_percentage
             ORDER BY tax_percentage DESC`,
            [startDate, endDate]
        );

        // Daily tax collection
        const dailyTax = await db.query(
            `SELECT 
                DATE(created_at) as date,
                COUNT(*) as bills_count,
                COALESCE(SUM(subtotal), 0) as taxable_amount,
                COALESCE(SUM(tax_amount), 0) as tax_collected,
                COALESCE(SUM(total_amount), 0) as total_with_tax
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2
             GROUP BY DATE(created_at)
             ORDER BY date`,
            [startDate, endDate]
        );

        // Tax by payment method
        const taxByPaymentMethod = await db.query(
            `SELECT 
                payment_method,
                COUNT(*) as transaction_count,
                COALESCE(SUM(subtotal), 0) as taxable_amount,
                COALESCE(SUM(tax_amount), 0) as tax_collected,
                COALESCE(SUM(total_amount), 0) as total_amount
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2
             GROUP BY payment_method
             ORDER BY tax_collected DESC`,
            [startDate, endDate]
        );

        // All bills with tax details (for download/export)
        const detailedBills = await db.query(
            `SELECT 
                bill_number,
                DATE(created_at) as date,
                customer_name,
                customer_phone,
                subtotal,
                discount_percentage,
                discount_amount,
                tax_percentage,
                tax_amount,
                total_amount,
                payment_method,
                payment_status
             FROM bills
             WHERE payment_status = 'paid'
               AND DATE(created_at) BETWEEN $1 AND $2
             ORDER BY created_at`,
            [startDate, endDate]
        );

        // Tax liability calculation
        const totalTaxCollected =
            parseFloat(taxSummary.rows[0].total_tax_collected) || 0;
        const totalTaxableAmount =
            parseFloat(taxSummary.rows[0].total_taxable_amount) || 0;

        // Effective tax rate
        const effectiveTaxRate =
            totalTaxableAmount > 0
                ? ((totalTaxCollected / totalTaxableAmount) * 100).toFixed(2)
                : 0;

        // Calculate days in period
        const days =
            Math.ceil(
                (new Date(endDate) - new Date(startDate)) /
                    (1000 * 60 * 60 * 24)
            ) + 1;

        // Monthly/quarterly projections
        const dailyAverage = totalTaxCollected / days;
        const monthlyProjection = dailyAverage * 30;
        const quarterlyProjection = dailyAverage * 90;
        const yearlyProjection = dailyAverage * 365;

        // Get system tax rate
        const systemTaxRate = await db.query(
            `SELECT setting_value 
             FROM settings 
             WHERE setting_key = 'tax_percentage'`
        );

        const configuredTaxRate =
            systemTaxRate.rows.length > 0
                ? parseFloat(systemTaxRate.rows[0].setting_value)
                : 0;

        res.json({
            success: true,
            message: "GST/Tax report generated successfully",
            data: {
                period: {
                    start_date: startDate,
                    end_date: endDate,
                    days: days,
                },
                summary: {
                    configured_tax_rate: configuredTaxRate,
                    effective_tax_rate: effectiveTaxRate,
                    total_bills: taxSummary.rows[0].total_bills,
                    total_taxable_amount: totalTaxableAmount,
                    total_tax_collected: totalTaxCollected,
                    total_discounts: parseFloat(
                        taxSummary.rows[0].total_discounts
                    ),
                    total_with_tax: parseFloat(
                        taxSummary.rows[0].total_with_tax
                    ),
                },
                breakdown: {
                    by_tax_rate: taxByRate.rows,
                    by_payment_method: taxByPaymentMethod.rows,
                },
                trends: {
                    daily_collection: dailyTax.rows,
                },
                projections: {
                    daily_average: dailyAverage.toFixed(2),
                    monthly_projection: monthlyProjection.toFixed(2),
                    quarterly_projection: quarterlyProjection.toFixed(2),
                    yearly_projection: yearlyProjection.toFixed(2),
                },
                detailed_bills: detailedBills.rows,
                tax_liability: {
                    total_collected: totalTaxCollected,
                    payment_due: totalTaxCollected, // In real scenario, might need to subtract payments made
                    status: "pending", // Would need payment tracking
                },
                compliance: {
                    reporting_period: `${startDate} to ${endDate}`,
                    total_transactions: taxSummary.rows[0].total_bills,
                    taxable_turnover: totalTaxableAmount,
                    tax_payable: totalTaxCollected,
                },
            },
        });
    } catch (error) {
        console.error("Error generating GST report:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate GST report",
            error: error.message,
        });
    }
});

module.exports = router;
