// routes/expenseRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

// Import category routes
const categoryRoutes = require("./expenseCategoryRoutes");
router.use("/categories", categoryRoutes);

/**
 * @swagger
 * components:
 *   schemas:
 *     Expense:
 *       type: object
 *       required:
 *         - amount
 *         - category_id
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated expense ID
 *         amount:
 *           type: number
 *           format: float
 *           description: Expense amount
 *         category_id:
 *           type: integer
 *           description: Expense category ID
 *         description:
 *           type: string
 *           description: Expense description
 *         date:
 *           type: string
 *           format: date
 *           description: Date of expense
 *         payment_method:
 *           type: string
 *           enum: [cash, card, upi, cheque, bank_transfer, other]
 *           description: Payment method
 *         vendor_name:
 *           type: string
 *           description: Vendor/supplier name
 *         receipt_number:
 *           type: string
 *           description: Receipt or invoice number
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
 *         category_id: 1
 *         description: Monthly electricity bill
 *         date: 2025-10-12
 *         payment_method: bank_transfer
 *         vendor_name: State Electricity Board
 *         receipt_number: INV-2025-001
 */

/**
 * @swagger
 * /api/expenses:
 *   get:
 *     summary: Get all expenses
 *     tags: [Expenses]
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
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: Filter by category ID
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
 *       - in: query
 *         name: payment_method
 *         schema:
 *           type: string
 *         description: Filter by payment method
 *     responses:
 *       200:
 *         description: List of expenses
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            category_id,
            start_date,
            end_date,
            payment_method,
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        let query = `
            SELECT 
                e.*,
                ec.name as category_name,
                ec.color as category_color,
                ec.icon as category_icon,
                COUNT(*) OVER() as total_count
            FROM expenses e
            LEFT JOIN expense_categories ec ON e.category_id = ec.id
            WHERE 1=1
        `;
        const params = [];

        // Filter by category
        if (category_id) {
            params.push(category_id);
            query += ` AND e.category_id = $${params.length}`;
        }

        // Filter by date range
        if (start_date) {
            params.push(start_date);
            query += ` AND e.date >= $${params.length}`;
        }

        if (end_date) {
            params.push(end_date);
            query += ` AND e.date <= $${params.length}`;
        }

        // Filter by payment method
        if (payment_method) {
            params.push(payment_method);
            query += ` AND e.payment_method = $${params.length}`;
        }

        query += ` ORDER BY e.date DESC, e.created_at DESC`;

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
            message: "Expenses retrieved successfully",
            data: data,
            pagination: {
                current_page: parseInt(page),
                total_pages: totalPages,
                total_items: totalCount,
                items_per_page: parseInt(limit),
            },
        });
    } catch (error) {
        console.error("Error fetching expenses:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch expenses",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/summary:
 *   get:
 *     summary: Get expense summary statistics
 *     tags: [Expenses]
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
 *         description: Expense summary statistics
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
                COALESCE(SUM(amount), 0) as total_expenses,
                COALESCE(AVG(amount), 0) as average_expense,
                COALESCE(MAX(amount), 0) as highest_expense,
                COALESCE(MIN(amount), 0) as lowest_expense
            FROM expenses
            ${whereClause}
        `;

        const summaryResult = await db.query(summaryQuery, params);

        // Get expenses by category
        const byCategoryQuery = `
            SELECT 
                ec.id,
                ec.name,
                ec.color,
                ec.icon,
                COUNT(e.id) as count,
                COALESCE(SUM(e.amount), 0) as total_amount,
                COALESCE(AVG(e.amount), 0) as average_amount
            FROM expense_categories ec
            LEFT JOIN expenses e ON ec.id = e.category_id ${whereClause.replace(
                "WHERE 1=1",
                "AND 1=1"
            )}
            GROUP BY ec.id, ec.name, ec.color, ec.icon
            HAVING COUNT(e.id) > 0
            ORDER BY total_amount DESC
        `;

        const byCategoryResult = await db.query(byCategoryQuery, params);

        // Get expenses by payment method
        const byPaymentQuery = `
            SELECT 
                payment_method,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) as total_amount
            FROM expenses
            ${whereClause}
            GROUP BY payment_method
            ORDER BY total_amount DESC
        `;

        const byPaymentResult = await db.query(byPaymentQuery, params);

        // Get daily trend (last 30 days if no date filter)
        let trendStartDate = start_date;
        let trendEndDate = end_date;

        if (!trendStartDate && !trendEndDate) {
            trendEndDate = new Date().toISOString().split("T")[0];
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            trendStartDate = thirtyDaysAgo.toISOString().split("T")[0];
        }

        const trendQuery = `
            SELECT 
                date,
                COUNT(*) as count,
                COALESCE(SUM(amount), 0) as total_amount
            FROM expenses
            WHERE date >= $1 AND date <= $2
            GROUP BY date
            ORDER BY date DESC
            LIMIT 30
        `;

        const trendResult = await db.query(trendQuery, [
            trendStartDate,
            trendEndDate,
        ]);

        res.json({
            success: true,
            message: "Expense summary retrieved successfully",
            data: {
                summary: summaryResult.rows[0],
                by_category: byCategoryResult.rows,
                by_payment_method: byPaymentResult.rows,
                daily_trend: trendResult.rows,
            },
        });
    } catch (error) {
        console.error("Error fetching expense summary:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch expense summary",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/{id}:
 *   get:
 *     summary: Get an expense by ID
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Expense ID
 *     responses:
 *       200:
 *         description: Expense details
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `SELECT 
                e.*,
                ec.name as category_name,
                ec.color as category_color,
                ec.icon as category_icon
             FROM expenses e
             LEFT JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense not found",
            });
        }

        res.json({
            success: true,
            message: "Expense retrieved successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error fetching expense:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch expense",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses:
 *   post:
 *     summary: Create a new expense
 *     tags: [Expenses]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - category_id
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 5000.00
 *               category_id:
 *                 type: integer
 *                 example: 1
 *               description:
 *                 type: string
 *                 example: Monthly electricity bill
 *               date:
 *                 type: string
 *                 format: date
 *                 example: 2025-10-12
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi, cheque, bank_transfer, other]
 *                 example: bank_transfer
 *               vendor_name:
 *                 type: string
 *                 example: State Electricity Board
 *               receipt_number:
 *                 type: string
 *                 example: INV-2025-001
 *               notes:
 *                 type: string
 *                 example: Paid on time
 *     responses:
 *       201:
 *         description: Expense created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    try {
        const {
            amount,
            category_id,
            description,
            date,
            payment_method = "cash",
            vendor_name,
            receipt_number,
            notes,
        } = req.body;

        // Validation
        if (!amount || amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid amount is required",
            });
        }

        if (!category_id) {
            return res.status(400).json({
                success: false,
                message: "Category is required",
            });
        }

        // Check if category exists
        const categoryCheck = await db.query(
            "SELECT * FROM expense_categories WHERE id = $1 AND is_active = true",
            [category_id]
        );

        if (categoryCheck.rows.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Invalid or inactive category",
            });
        }

        const validPaymentMethods = [
            "cash",
            "card",
            "upi",
            "cheque",
            "bank_transfer",
            "other",
        ];
        if (!validPaymentMethods.includes(payment_method)) {
            return res.status(400).json({
                success: false,
                message: "Invalid payment method",
            });
        }

        // Use current date if not provided
        const expenseDate = date || new Date().toISOString().split("T")[0];

        const result = await db.query(
            `INSERT INTO expenses (amount, category_id, description, date, payment_method, vendor_name, receipt_number, notes)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING *`,
            [
                amount,
                category_id,
                description || null,
                expenseDate,
                payment_method,
                vendor_name || null,
                receipt_number || null,
                notes || null,
            ]
        );

        // Fetch category details
        const expenseWithCategory = await db.query(
            `SELECT 
                e.*,
                ec.name as category_name,
                ec.color as category_color,
                ec.icon as category_icon
             FROM expenses e
             LEFT JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.id = $1`,
            [result.rows[0].id]
        );

        res.status(201).json({
            success: true,
            message: "Expense created successfully",
            data: expenseWithCategory.rows[0],
        });
    } catch (error) {
        console.error("Error creating expense:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create expense",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/{id}:
 *   put:
 *     summary: Update an expense
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Expense ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *               category_id:
 *                 type: integer
 *               description:
 *                 type: string
 *               date:
 *                 type: string
 *                 format: date
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi, cheque, bank_transfer, other]
 *               vendor_name:
 *                 type: string
 *               receipt_number:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Expense updated successfully
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
router.put("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            amount,
            category_id,
            description,
            date,
            payment_method,
            vendor_name,
            receipt_number,
            notes,
        } = req.body;

        // Check if expense exists
        const checkResult = await db.query(
            "SELECT * FROM expenses WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense not found",
            });
        }

        // Validation
        if (amount !== undefined && amount <= 0) {
            return res.status(400).json({
                success: false,
                message: "Amount must be greater than 0",
            });
        }

        if (category_id) {
            const categoryCheck = await db.query(
                "SELECT * FROM expense_categories WHERE id = $1 AND is_active = true",
                [category_id]
            );

            if (categoryCheck.rows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or inactive category",
                });
            }
        }

        if (payment_method) {
            const validPaymentMethods = [
                "cash",
                "card",
                "upi",
                "cheque",
                "bank_transfer",
                "other",
            ];
            if (!validPaymentMethods.includes(payment_method)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid payment method",
                });
            }
        }

        // Update expense
        const result = await db.query(
            `UPDATE expenses
             SET amount = COALESCE($1, amount),
                 category_id = COALESCE($2, category_id),
                 description = COALESCE($3, description),
                 date = COALESCE($4, date),
                 payment_method = COALESCE($5, payment_method),
                 vendor_name = COALESCE($6, vendor_name),
                 receipt_number = COALESCE($7, receipt_number),
                 notes = COALESCE($8, notes),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $9
             RETURNING *`,
            [
                amount,
                category_id,
                description,
                date,
                payment_method,
                vendor_name,
                receipt_number,
                notes,
                id,
            ]
        );

        // Fetch category details
        const expenseWithCategory = await db.query(
            `SELECT 
                e.*,
                ec.name as category_name,
                ec.color as category_color,
                ec.icon as category_icon
             FROM expenses e
             LEFT JOIN expense_categories ec ON e.category_id = ec.id
             WHERE e.id = $1`,
            [id]
        );

        res.json({
            success: true,
            message: "Expense updated successfully",
            data: expenseWithCategory.rows[0],
        });
    } catch (error) {
        console.error("Error updating expense:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update expense",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/{id}:
 *   delete:
 *     summary: Delete an expense
 *     tags: [Expenses]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Expense ID
 *     responses:
 *       200:
 *         description: Expense deleted successfully
 *       404:
 *         description: Expense not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if expense exists
        const checkResult = await db.query(
            "SELECT * FROM expenses WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense not found",
            });
        }

        await db.query("DELETE FROM expenses WHERE id = $1", [id]);

        res.json({
            success: true,
            message: "Expense deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting expense:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete expense",
            error: error.message,
        });
    }
});

module.exports = router;
