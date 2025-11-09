// routes/incomeRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     Income:
 *       type: object
 *       required:
 *         - amount
 *         - source
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated income ID
 *         amount:
 *           type: number
 *           format: float
 *           description: Income amount
 *         source:
 *           type: string
 *           enum: [catering, tips, events, delivery, other]
 *           description: Source of income
 *         description:
 *           type: string
 *           description: Income description
 *         date:
 *           type: string
 *           format: date
 *           description: Date of income
 *         payment_method:
 *           type: string
 *           enum: [cash, card, upi, other]
 *           description: Payment method
 *         notes:
 *           type: string
 *           description: Additional notes
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         amount: 5000.00
 *         source: catering
 *         description: Corporate lunch catering for Tech Company
 *         date: 2025-10-12
 *         payment_method: card
 *         notes: 50 people, vegetarian menu
 */

/**
 * @swagger
 * /api/income:
 *   get:
 *     summary: Get all extra income records
 *     tags: [Income]
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *         description: Items per page
 *       - in: query
 *         name: source
 *         schema:
 *           type: string
 *           enum: [catering, tips, events, delivery, other]
 *         description: Filter by income source
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter from this date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter until this date
 *     responses:
 *       200:
 *         description: List of income records
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            source,
            start_date,
            end_date,
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        let query = `
            SELECT 
                *,
                COUNT(*) OVER() as total_count
            FROM extra_income
            WHERE 1=1
        `;
        const params = [];

        // Filter by source
        if (source) {
            params.push(source);
            query += ` AND source = $${params.length}`;
        }

        // Filter by date range
        if (start_date) {
            params.push(start_date);
            query += ` AND date >= $${params.length}`;
        }

        if (end_date) {
            params.push(end_date);
            query += ` AND date <= $${params.length}`;
        }

        query += ` ORDER BY date DESC, created_at DESC`;

        // Add pagination
        params.push(parseInt(limit));
        query += ` LIMIT $${params.length}`;

        params.push(offset);
        query += ` OFFSET $${params.length}`;

        const result = await db.query(query, params);

        const totalCount =
            result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
        const totalPages = Math.ceil(totalCount / parseInt(limit));

        // Remove total_count from each row
        const data = result.rows.map((row) => {
            const { total_count, ...rowData } = row;
            return rowData;
        });

        res.json({
            success: true,
            message: "Income records retrieved successfully",
            data: data,
            pagination: {
                current_page: parseInt(page),
                total_pages: totalPages,
                total_items: totalCount,
                items_per_page: parseInt(limit),
            },
        });
    } catch (error) {
        console.error("Error fetching income records:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch income records",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/income/summary:
 *   get:
 *     summary: Get income summary statistics
 *     tags: [Income]
 *     parameters:
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter from this date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter until this date
 *     responses:
 *       200:
 *         description: Income summary statistics
 *       500:
 *         description: Server error
 */
router.get("/summary", authenticateToken, async (req, res) => {
    try {
        const { start_date, end_date } = req.query;

        let whereClause = "WHERE 1=1";
        const params = [];

        if (start_date) {
            params.push(start_date);
            whereClause += ` AND date >= $${params.length}`;
        }

        if (end_date) {
            params.push(end_date);
            whereClause += ` AND date <= $${params.length}`;
        }

        // Get overall summary
        const summaryQuery = `
            SELECT 
                COUNT(*) as total_records,
                COALESCE(SUM(amount), 0) as total_income,
                COALESCE(AVG(amount), 0) as average_income,
                COALESCE(MAX(amount), 0) as highest_income,
                COALESCE(MIN(amount), 0) as lowest_income
            FROM extra_income
            ${whereClause}
        `;

        const summaryResult = await db.query(summaryQuery, params);

        // Get income by source
        const bySourceQuery = `
            SELECT 
                source,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) as total_amount
            FROM extra_income
            ${whereClause}
            GROUP BY source
            ORDER BY total_amount DESC
        `;

        const bySourceResult = await db.query(bySourceQuery, params);

        // Get income by payment method
        const byPaymentQuery = `
            SELECT 
                payment_method,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) as total_amount
            FROM extra_income
            ${whereClause}
            GROUP BY payment_method
            ORDER BY total_amount DESC
        `;

        const byPaymentResult = await db.query(byPaymentQuery, params);

        res.json({
            success: true,
            message: "Income summary retrieved successfully",
            data: {
                summary: summaryResult.rows[0],
                by_source: bySourceResult.rows,
                by_payment_method: byPaymentResult.rows,
            },
        });
    } catch (error) {
        console.error("Error fetching income summary:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch income summary",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/income/{id}:
 *   get:
 *     summary: Get an income record by ID
 *     tags: [Income]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Income record ID
 *     responses:
 *       200:
 *         description: Income record details
 *       404:
 *         description: Income record not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            "SELECT * FROM extra_income WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Income record not found",
            });
        }

        res.json({
            success: true,
            message: "Income record retrieved successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error fetching income record:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch income record",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/income:
 *   post:
 *     summary: Create a new income record
 *     tags: [Income]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - source
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 5000.00
 *               source:
 *                 type: string
 *                 enum: [catering, tips, events, delivery, other]
 *                 example: catering
 *               description:
 *                 type: string
 *                 example: Corporate lunch catering
 *               date:
 *                 type: string
 *                 format: date
 *                 example: 2025-10-12
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi, other]
 *                 example: card
 *               notes:
 *                 type: string
 *                 example: 50 people vegetarian menu
 *     responses:
 *       201:
 *         description: Income record created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    try {
        const {
            amount,
            source,
            description,
            date,
            payment_method = "cash",
            notes,
        } = req.body;

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid amount is required",
            });
        }

        if (!source || source.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Income source is required",
            });
        }

        const validSources = [
            "catering",
            "tips",
            "events",
            "delivery",
            "other",
        ];
        if (!validSources.includes(source)) {
            return res.status(400).json({
                success: false,
                message: "Invalid income source",
            });
        }

        const validPaymentMethods = ["cash", "card", "upi", "other"];
        if (!validPaymentMethods.includes(payment_method)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method",
            });
        }

        // Use current date if not provided
        const incomeDate = date || new Date().toISOString().split("T")[0];

        const result = await db.query(
            `INSERT INTO extra_income (amount, source, description, date, payment_method, notes)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING *`,
            [
                amount,
                source,
                description || null,
                incomeDate,
                payment_method,
                notes || null,
            ]
        );

        res.status(201).json({
            success: true,
            message: "Income record created successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error creating income record:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create income record",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/income/{id}:
 *   put:
 *     summary: Update an income record
 *     tags: [Income]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Income record ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *               source:
 *                 type: string
 *                 enum: [catering, tips, events, delivery, other]
 *               description:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi, other]
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Income record updated successfully
 *       404:
 *         description: Income record not found
 *       500:
 *         description: Server error
 */
router.put("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const { amount, source, description, date, payment_method, notes } =
            req.body;

        // Check if record exists
        const checkResult = await db.query(
            "SELECT * FROM extra_income WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Income record not found",
            });
        }

        // Validation
        if (amount !== undefined && amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be greater than 0",
            });
        }

        if (source) {
            const validSources = [
                "catering",
                "tips",
                "events",
                "delivery",
                "other",
            ];
            if (!validSources.includes(source)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid income source",
                });
            }
        }

        if (payment_method) {
            const validPaymentMethods = ["cash", "card", "upi", "other"];
            if (!validPaymentMethods.includes(payment_method)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment method",
                });
            }
        }

        // Update record
        const result = await db.query(
            `UPDATE extra_income
             SET amount = COALESCE($1, amount),
                 source = COALESCE($2, source),
                 description = COALESCE($3, description),
                 date = COALESCE($4, date),
                 payment_method = COALESCE($5, payment_method),
                 notes = COALESCE($6, notes),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $7
             RETURNING *`,
            [amount, source, description, date, payment_method, notes, id]
        );

        res.json({
            success: true,
            message: "Income record updated successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error updating income record:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update income record",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/income/{id}:
 *   delete:
 *     summary: Delete an income record
 *     tags: [Income]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Income record ID
 *     responses:
 *       200:
 *         description: Income record deleted successfully
 *       404:
 *         description: Income record not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if record exists
        const checkResult = await db.query(
            "SELECT * FROM extra_income WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Income record not found",
            });
        }

        await db.query("DELETE FROM extra_income WHERE id = $1", [id]);

        res.json({
            success: true,
            message: "Income record deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting income record:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete income record",
            error: error.message,
        });
    }
});

module.exports = router;
