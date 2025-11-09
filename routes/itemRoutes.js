// routes/itemRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     MenuItem:
 *       type: object
 *       required:
 *         - name
 *         - make_price
 *         - price
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated item ID
 *         name:
 *           type: string
 *           description: Item name
 *         description:
 *           type: string
 *           description: Item description
 *         make_price:
 *           type: number
 *           format: float
 *           description: Cost/Making price of the item
 *         price:
 *           type: number
 *           format: float
 *           description: Selling price of the item
 *         profit:
 *           type: number
 *           format: float
 *           description: Profit amount (price - make_price)
 *         profit_percentage:
 *           type: number
 *           format: float
 *           description: Profit percentage
 *         category_id:
 *           type: integer
 *           description: Category ID this item belongs to
 *         is_available:
 *           type: boolean
 *           description: Whether item is available
 *         image_url:
 *           type: string
 *           description: Item image URL
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *         category_name:
 *           type: string
 *           description: Category name (from join)
 *       example:
 *         id: 1
 *         name: Butter Chicken
 *         description: Creamy tomato-based curry
 *         make_price: 200.00
 *         price: 350.00
 *         profit: 150.00
 *         profit_percentage: 75.00
 *         category_id: 2
 *         is_available: true
 *         image_url: null
 *         category_name: Main Course
 */

/**
 * @swagger
 * /api/items:
 *   get:
 *     summary: Get all menu items
 *     tags: [Menu Items]
 *     parameters:
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: Filter by category ID
 *       - in: query
 *         name: available
 *         schema:
 *           type: boolean
 *         description: Filter by availability
 *     responses:
 *       200:
 *         description: List of all menu items with profit calculations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/MenuItem'
 *                 count:
 *                   type: integer
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { category_id, available } = req.query;

        let query = `
      SELECT 
        mi.*,
        c.name as category_name,
        (mi.price - mi.make_price) as profit,
        ROUND(((mi.price - mi.make_price) / mi.make_price * 100)::numeric, 2) as profit_percentage
      FROM menu_items mi 
      LEFT JOIN categories c ON mi.category_id = c.id 
      WHERE 1=1
    `;
        const params = [];

        // Filter by category
        if (category_id) {
            params.push(category_id);
            query += ` AND mi.category_id = $${params.length}`;
        }

        // Filter by availability
        if (available !== undefined) {
            params.push(available === "true");
            query += ` AND mi.is_available = $${params.length}`;
        }

        query += " ORDER BY c.name, mi.name";

        const result = await db.query(query, params);

        res.json({
            success: true,
            message: "Menu items retrieved successfully",
            data: result.rows,
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error fetching menu items:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menu items",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/items/{id}:
 *   get:
 *     summary: Get a menu item by ID
 *     tags: [Menu Items]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu item ID
 *     responses:
 *       200:
 *         description: Menu item details with profit calculations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/MenuItem'
 *       404:
 *         description: Menu item not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `SELECT 
        mi.*,
        c.name as category_name,
        (mi.price - mi.make_price) as profit,
        ROUND(((mi.price - mi.make_price) / mi.make_price * 100)::numeric, 2) as profit_percentage
       FROM menu_items mi 
       LEFT JOIN categories c ON mi.category_id = c.id 
       WHERE mi.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Menu item not found",
            });
        }

        res.json({
            success: true,
            message: "Menu item retrieved successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error fetching menu item:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menu item",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/items:
 *   post:
 *     summary: Create a new menu item
 *     tags: [Menu Items]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - make_price
 *               - price
 *             properties:
 *               name:
 *                 type: string
 *                 example: Chicken Biryani
 *               description:
 *                 type: string
 *                 example: Aromatic rice with spiced chicken
 *               make_price:
 *                 type: number
 *                 example: 150.00
 *               price:
 *                 type: number
 *                 example: 280.00
 *               category_id:
 *                 type: integer
 *                 example: 2
 *               image_url:
 *                 type: string
 *                 example: null
 *     responses:
 *       201:
 *         description: Menu item created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    try {
        const { name, description, make_price, price, category_id, image_url } =
            req.body;

        // Validation
        if (!name || name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Item name is required",
            });
        }

        if (!make_price || make_price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid making price is required",
            });
        }

        if (!price || price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid selling price is required",
            });
        }

        if (price <= make_price) {
            return res.status(400).json({
                success: false,
                message: "Selling price must be greater than making price",
            });
        }

        // Check if category exists (if provided)
        if (category_id) {
            const categoryCheck = await db.query(
                "SELECT * FROM categories WHERE id = $1",
                [category_id]
            );

            if (categoryCheck.rows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "Category not found",
                });
            }
        }

        // Insert new menu item
        const result = await db.query(
            `INSERT INTO menu_items (name, description, make_price, price, category_id, image_url) 
       VALUES ($1, $2, $3, $4, $5, $6) 
       RETURNING *,
       (price - make_price) as profit,
       ROUND(((price - make_price) / make_price * 100)::numeric, 2) as profit_percentage`,
            [
                name.trim(),
                description || null,
                make_price,
                price,
                category_id || null,
                image_url || null,
            ]
        );

        res.status(201).json({
            success: true,
            message: "Menu item created successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error creating menu item:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create menu item",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/items/{id}:
 *   put:
 *     summary: Update a menu item
 *     tags: [Menu Items]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu item ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: Butter Chicken (Updated)
 *               description:
 *                 type: string
 *                 example: Rich and creamy tomato curry
 *               make_price:
 *                 type: number
 *                 example: 220.00
 *               price:
 *                 type: number
 *                 example: 380.00
 *               category_id:
 *                 type: integer
 *                 example: 2
 *               is_available:
 *                 type: boolean
 *                 example: true
 *               image_url:
 *                 type: string
 *                 example: null
 *     responses:
 *       200:
 *         description: Menu item updated successfully
 *       404:
 *         description: Menu item not found
 *       500:
 *         description: Server error
 */
router.put("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;
        const {
            name,
            description,
            make_price,
            price,
            category_id,
            is_available,
            image_url,
        } = req.body;

        // Check if item exists
        const checkResult = await db.query(
            "SELECT * FROM menu_items WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Menu item not found",
            });
        }

        // Validation
        if (name && name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Item name cannot be empty",
            });
        }

        if (make_price && make_price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Making price must be greater than 0",
            });
        }

        if (price && price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Selling price must be greater than 0",
            });
        }

        // Check if price > make_price (if both provided)
        const finalMakePrice = make_price || checkResult.rows[0].make_price;
        const finalPrice = price || checkResult.rows[0].price;

        if (finalPrice <= finalMakePrice) {
            return res.status(400).json({
                success: false,
                message: "Selling price must be greater than making price",
            });
        }

        // Update menu item
        const result = await db.query(
            `UPDATE menu_items 
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           make_price = COALESCE($3, make_price),
           price = COALESCE($4, price),
           category_id = COALESCE($5, category_id),
           is_available = COALESCE($6, is_available),
           image_url = COALESCE($7, image_url),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8 
       RETURNING *,
       (price - make_price) as profit,
       ROUND(((price - make_price) / make_price * 100)::numeric, 2) as profit_percentage`,
            [
                name,
                description,
                make_price,
                price,
                category_id,
                is_available,
                image_url,
                id,
            ]
        );

        res.json({
            success: true,
            message: "Menu item updated successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error updating menu item:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update menu item",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/items/{id}:
 *   delete:
 *     summary: Delete a menu item
 *     tags: [Menu Items]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Menu item ID
 *     responses:
 *       200:
 *         description: Menu item deleted successfully
 *       404:
 *         description: Menu item not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if item exists
        const checkResult = await db.query(
            "SELECT * FROM menu_items WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Menu item not found",
            });
        }

        // Delete menu item
        await db.query("DELETE FROM menu_items WHERE id = $1", [id]);

        res.json({
            success: true,
            message: "Menu item deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting menu item:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete menu item",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/items/category/{categoryId}:
 *   get:
 *     summary: Get menu items by category
 *     tags: [Menu Items]
 *     parameters:
 *       - in: path
 *         name: categoryId
 *         required: true
 *         schema:
 *           type: integer
 *         description: Category ID
 *     responses:
 *       200:
 *         description: List of menu items in category with profit calculations
 *       500:
 *         description: Server error
 */
router.get("/category/:categoryId", authenticateToken, async (req, res) => {
    try {
        const { categoryId } = req.params;

        const result = await db.query(
            `SELECT 
        mi.*,
        c.name as category_name,
        (mi.price - mi.make_price) as profit,
        ROUND(((mi.price - mi.make_price) / mi.make_price * 100)::numeric, 2) as profit_percentage
       FROM menu_items mi 
       LEFT JOIN categories c ON mi.category_id = c.id 
       WHERE mi.category_id = $1 AND mi.is_available = true
       ORDER BY mi.name`,
            [categoryId]
        );

        res.json({
            success: true,
            message: "Menu items retrieved successfully",
            data: result.rows,
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error fetching menu items by category:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menu items",
            error: error.message,
        });
    }
});

module.exports = router;
