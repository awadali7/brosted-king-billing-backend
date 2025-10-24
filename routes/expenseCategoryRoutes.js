// routes/expenseCategoryRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");

/**
 * @swagger
 * components:
 *   schemas:
 *     ExpenseCategory:
 *       type: object
 *       required:
 *         - name
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated category ID
 *         name:
 *           type: string
 *           description: Category name
 *         description:
 *           type: string
 *           description: Category description
 *         color:
 *           type: string
 *           description: Color code for UI display
 *         icon:
 *           type: string
 *           description: Icon identifier
 *         is_active:
 *           type: boolean
 *           description: Whether category is active
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *       example:
 *         id: 1
 *         name: Utilities
 *         description: Electricity, water, gas bills
 *         color: #FF6B6B
 *         icon: bolt
 *         is_active: true
 */

/**
 * @swagger
 * /api/expenses/categories:
 *   get:
 *     summary: Get all expense categories
 *     tags: [Expense Categories]
 *     parameters:
 *       - in: query
 *         name: is_active
 *         schema:
 *           type: boolean
 *         description: Filter by active status
 *     responses:
 *       200:
 *         description: List of all expense categories
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const { is_active } = req.query;

        let query = "SELECT * FROM expense_categories WHERE 1=1";
        const params = [];

        if (is_active !== undefined) {
            params.push(is_active === "true");
            query += ` AND is_active = $${params.length}`;
        }

        query += " ORDER BY name";

        const result = await db.query(query, params);

        res.json({
            success: true,
            message: "Expense categories retrieved successfully",
            data: result.rows,
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error fetching expense categories:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch expense categories",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/categories/{id}:
 *   get:
 *     summary: Get an expense category by ID
 *     tags: [Expense Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category details
 *       404:
 *         description: Category not found
 *       500:
 *         description: Server error
 */
router.get("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            "SELECT * FROM expense_categories WHERE id = $1",
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense category not found",
            });
        }

        res.json({
            success: true,
            message: "Expense category retrieved successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error fetching expense category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch expense category",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/categories:
 *   post:
 *     summary: Create a new expense category
 *     tags: [Expense Categories]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Utilities
 *               description:
 *                 type: string
 *                 example: Electricity, water, gas bills
 *               color:
 *                 type: string
 *                 example: "#FF6B6B"
 *               icon:
 *                 type: string
 *                 example: bolt
 *     responses:
 *       201:
 *         description: Category created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", async (req, res) => {
    try {
        const { name, description, color, icon } = req.body;

        // Validation
        if (!name || name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Category name is required",
            });
        }

        // Check for duplicate name
        const checkResult = await db.query(
            "SELECT * FROM expense_categories WHERE LOWER(name) = LOWER($1)",
            [name]
        );

        if (checkResult.rows.length > 0) {
            return res.status(400).json({
                success: false,
                message: "Category with this name already exists",
            });
        }

        const result = await db.query(
            `INSERT INTO expense_categories (name, description, color, icon)
             VALUES ($1, $2, $3, $4)
             RETURNING *`,
            [name.trim(), description || null, color || null, icon || null]
        );

        res.status(201).json({
            success: true,
            message: "Expense category created successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error creating expense category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create expense category",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/categories/{id}:
 *   put:
 *     summary: Update an expense category
 *     tags: [Expense Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               color:
 *                 type: string
 *               icon:
 *                 type: string
 *               is_active:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Category updated successfully
 *       404:
 *         description: Category not found
 *       500:
 *         description: Server error
 */
router.put("/:id", async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description, color, icon, is_active } = req.body;

        // Check if category exists
        const checkResult = await db.query(
            "SELECT * FROM expense_categories WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense category not found",
            });
        }

        // Validation
        if (name && name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Category name cannot be empty",
            });
        }

        // Check for duplicate name (excluding current category)
        if (name) {
            const nameCheckResult = await db.query(
                "SELECT * FROM expense_categories WHERE LOWER(name) = LOWER($1) AND id != $2",
                [name, id]
            );

            if (nameCheckResult.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Another category with this name already exists",
                });
            }
        }

        // Update category
        const result = await db.query(
            `UPDATE expense_categories
             SET name = COALESCE($1, name),
                 description = COALESCE($2, description),
                 color = COALESCE($3, color),
                 icon = COALESCE($4, icon),
                 is_active = COALESCE($5, is_active),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $6
             RETURNING *`,
            [name, description, color, icon, is_active, id]
        );

        res.json({
            success: true,
            message: "Expense category updated successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error updating expense category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update expense category",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/expenses/categories/{id}:
 *   delete:
 *     summary: Delete an expense category
 *     tags: [Expense Categories]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     responses:
 *       200:
 *         description: Category deleted successfully
 *       400:
 *         description: Cannot delete category with expenses
 *       404:
 *         description: Category not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", async (req, res) => {
    try {
        const { id } = req.params;

        // Check if category exists
        const checkResult = await db.query(
            "SELECT * FROM expense_categories WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Expense category not found",
            });
        }

        // Check if category has expenses
        const expensesCheck = await db.query(
            "SELECT COUNT(*) as count FROM expenses WHERE category_id = $1",
            [id]
        );

        if (parseInt(expensesCheck.rows[0].count) > 0) {
            return res.status(400).json({
                success: false,
                message: "Cannot delete category with existing expenses",
            });
        }

        await db.query("DELETE FROM expense_categories WHERE id = $1", [id]);

        res.json({
            success: true,
            message: "Expense category deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting expense category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete expense category",
            error: error.message,
        });
    }
});

module.exports = router;
