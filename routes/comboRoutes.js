// routes/comboRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     Combo:
 *       type: object
 *       required:
 *         - name
 *         - make_price
 *         - price
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated combo ID
 *         name:
 *           type: string
 *           description: Combo name
 *         description:
 *           type: string
 *           description: Combo description
 *         make_price:
 *           type: number
 *           format: float
 *           description: Combo making/cost price
 *         price:
 *           type: number
 *           format: float
 *           description: Combo selling price
 *         profit:
 *           type: number
 *           format: float
 *           description: Profit amount (price - make_price)
 *         profit_percentage:
 *           type: number
 *           format: float
 *           description: Profit percentage
 *         total_items_make_price:
 *           type: number
 *           format: float
 *           description: Total making cost of all items in combo (calculated from items)
 *         is_available:
 *           type: boolean
 *           description: Whether combo is available
 *         image_url:
 *           type: string
 *           description: Combo image URL
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *         items:
 *           type: array
 *           description: Items included in the combo
 *           items:
 *             type: object
 *             properties:
 *               item_id:
 *                 type: integer
 *               item_name:
 *                 type: string
 *               quantity:
 *                 type: integer
 *               make_price:
 *                 type: number
 *               price:
 *                 type: number
 *               total_make_price:
 *                 type: number
 *       example:
 *         id: 1
 *         name: Family Meal Deal
 *         description: Perfect for 4 people
 *         make_price: 600.00
 *         price: 1200.00
 *         profit: 600.00
 *         profit_percentage: 100.00
 *         total_items_make_price: 650.00
 *         is_available: true
 *         items:
 *           - item_id: 1
 *             item_name: Butter Chicken
 *             quantity: 2
 *             make_price: 200.00
 *             price: 350.00
 *             total_make_price: 400.00
 */

/**
 * @swagger
 * /api/combos:
 *   get:
 *     summary: Get all combos
 *     tags: [Combos]
 *     parameters:
 *       - in: query
 *         name: available
 *         schema:
 *           type: boolean
 *         description: Filter by availability
 *     responses:
 *       200:
 *         description: List of all combos with items and profit calculations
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
 *                     $ref: '#/components/schemas/Combo'
 *                 count:
 *                   type: integer
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const { available } = req.query;

        let query = `
            SELECT 
                c.*,
                (c.price - c.make_price) as profit,
                ROUND(((c.price - c.make_price) / c.make_price * 100)::numeric, 2) as profit_percentage,
                COALESCE(SUM(ci.quantity * mi.make_price), 0) as total_items_make_price
            FROM combos c
            LEFT JOIN combo_items ci ON c.id = ci.combo_id
            LEFT JOIN menu_items mi ON ci.item_id = mi.id
            WHERE 1=1
        `;
        const params = [];

        if (available !== undefined) {
            params.push(available === "true");
            query += ` AND c.is_available = $${params.length}`;
        }

        query += ` GROUP BY c.id ORDER BY c.name`;

        const combosResult = await db.query(query, params);

        // Fetch items for each combo
        const combosWithItems = await Promise.all(
            combosResult.rows.map(async (combo) => {
                const itemsResult = await db.query(
                    `SELECT 
                        ci.item_id,
                        ci.quantity,
                        mi.name as item_name,
                        mi.make_price,
                        mi.price,
                        mi.image_url as item_image_url,
                        (ci.quantity * mi.make_price) as total_make_price,
                        (ci.quantity * mi.price) as total_price
                    FROM combo_items ci
                    JOIN menu_items mi ON ci.item_id = mi.id
                    WHERE ci.combo_id = $1
                    ORDER BY mi.name`,
                    [combo.id]
                );

                return {
                    ...combo,
                    items: itemsResult.rows,
                };
            })
        );

        res.json({
            success: true,
            message: "Combos retrieved successfully",
            data: combosWithItems,
            count: combosWithItems.length,
        });
    } catch (error) {
        console.error("Error fetching combos:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch combos",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/combos/{id}:
 *   get:
 *     summary: Get a combo by ID
 *     tags: [Combos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Combo ID
 *     responses:
 *       200:
 *         description: Combo details with items and profit calculations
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
 *                   $ref: '#/components/schemas/Combo'
 *       404:
 *         description: Combo not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const comboResult = await db.query(
            `SELECT 
                c.*,
                (c.price - c.make_price) as profit,
                ROUND(((c.price - c.make_price) / c.make_price * 100)::numeric, 2) as profit_percentage,
                COALESCE(SUM(ci.quantity * mi.make_price), 0) as total_items_make_price
            FROM combos c
            LEFT JOIN combo_items ci ON c.id = ci.combo_id
            LEFT JOIN menu_items mi ON ci.item_id = mi.id
            WHERE c.id = $1
            GROUP BY c.id`,
            [id]
        );

        if (comboResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Combo not found",
            });
        }

        // Fetch items for the combo
        const itemsResult = await db.query(
            `SELECT 
                ci.item_id,
                ci.quantity,
                mi.name as item_name,
                mi.make_price,
                mi.price,
                mi.image_url as item_image_url,
                mi.description as item_description,
                (ci.quantity * mi.make_price) as total_make_price,
                (ci.quantity * mi.price) as total_price
            FROM combo_items ci
            JOIN menu_items mi ON ci.item_id = mi.id
            WHERE ci.combo_id = $1
            ORDER BY mi.name`,
            [id]
        );

        const combo = {
            ...comboResult.rows[0],
            items: itemsResult.rows,
        };

        res.json({
            success: true,
            message: "Combo retrieved successfully",
            data: combo,
        });
    } catch (error) {
        console.error("Error fetching combo:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch combo",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/combos:
 *   post:
 *     summary: Create a new combo
 *     tags: [Combos]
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
 *               - items
 *             properties:
 *               name:
 *                 type: string
 *                 example: Family Meal Deal
 *               description:
 *                 type: string
 *                 example: Perfect combo for 4 people
 *               make_price:
 *                 type: number
 *                 example: 600.00
 *               price:
 *                 type: number
 *                 example: 1200.00
 *               image_url:
 *                 type: string
 *                 example: null
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     item_id:
 *                       type: integer
 *                       example: 1
 *                     quantity:
 *                       type: integer
 *                       example: 2
 *     responses:
 *       201:
 *         description: Combo created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { name, description, make_price, price, image_url, items } =
            req.body;

        // Validation
        if (!name || name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Combo name is required",
            });
        }

        if (!make_price || make_price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid combo making price is required",
            });
        }

        if (!price || price <= 0) {
            return res.status(400).json({
                success: false,
                message: "Valid combo price is required",
            });
        }

        if (price <= make_price) {
            return res.status(400).json({
                success: false,
                message: "Selling price must be greater than making price",
            });
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one item is required in the combo",
            });
        }

        // Validate items
        for (const item of items) {
            if (!item.item_id || !item.quantity || item.quantity <= 0) {
                return res.status(400).json({
                    success: false,
                    message: "Each item must have valid item_id and quantity",
                });
            }

            // Check if item exists
            const itemCheck = await client.query(
                "SELECT * FROM menu_items WHERE id = $1",
                [item.item_id]
            );

            if (itemCheck.rows.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: `Menu item with ID ${item.item_id} not found`,
                });
            }
        }

        // Start transaction
        await client.query("BEGIN");

        // Insert combo
        const comboResult = await client.query(
            `INSERT INTO combos (name, description, make_price, price, image_url) 
             VALUES ($1, $2, $3, $4, $5) 
             RETURNING *`,
            [
                name.trim(),
                description || null,
                make_price,
                price,
                image_url || null,
            ]
        );

        const comboId = comboResult.rows[0].id;

        // Insert combo items
        for (const item of items) {
            await client.query(
                `INSERT INTO combo_items (combo_id, item_id, quantity) 
                 VALUES ($1, $2, $3)`,
                [comboId, item.item_id, item.quantity]
            );
        }

        // Commit transaction
        await client.query("COMMIT");

        // Fetch complete combo with items and calculations
        const finalCombo = await db.query(
            `SELECT 
                c.*,
                (c.price - c.make_price) as profit,
                ROUND(((c.price - c.make_price) / c.make_price * 100)::numeric, 2) as profit_percentage,
                COALESCE(SUM(ci.quantity * mi.make_price), 0) as total_items_make_price
            FROM combos c
            LEFT JOIN combo_items ci ON c.id = ci.combo_id
            LEFT JOIN menu_items mi ON ci.item_id = mi.id
            WHERE c.id = $1
            GROUP BY c.id`,
            [comboId]
        );

        const itemsResult = await db.query(
            `SELECT 
                ci.item_id,
                ci.quantity,
                mi.name as item_name,
                mi.make_price,
                mi.price,
                (ci.quantity * mi.make_price) as total_make_price,
                (ci.quantity * mi.price) as total_price
            FROM combo_items ci
            JOIN menu_items mi ON ci.item_id = mi.id
            WHERE ci.combo_id = $1`,
            [comboId]
        );

        res.status(201).json({
            success: true,
            message: "Combo created successfully",
            data: {
                ...finalCombo.rows[0],
                items: itemsResult.rows,
            },
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error creating combo:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create combo",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/combos/{id}:
 *   put:
 *     summary: Update a combo
 *     tags: [Combos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Combo ID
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
 *               make_price:
 *                 type: number
 *               price:
 *                 type: number
 *               is_available:
 *                 type: boolean
 *               image_url:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     item_id:
 *                       type: integer
 *                     quantity:
 *                       type: integer
 *     responses:
 *       200:
 *         description: Combo updated successfully
 *       404:
 *         description: Combo not found
 *       500:
 *         description: Server error
 */
router.put("/:id", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { id } = req.params;
        const {
            name,
            description,
            make_price,
            price,
            is_available,
            image_url,
            items,
        } = req.body;

        // Check if combo exists
        const checkResult = await client.query(
            "SELECT * FROM combos WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Combo not found",
            });
        }

        // Validation
        if (name && name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Combo name cannot be empty",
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

        // Start transaction
        await client.query("BEGIN");

        // Update combo
        await client.query(
            `UPDATE combos 
             SET name = COALESCE($1, name),
                 description = COALESCE($2, description),
                 make_price = COALESCE($3, make_price),
                 price = COALESCE($4, price),
                 is_available = COALESCE($5, is_available),
                 image_url = COALESCE($6, image_url),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $7`,
            [name, description, make_price, price, is_available, image_url, id]
        );

        // Update items if provided
        if (items && Array.isArray(items)) {
            // Delete existing items
            await client.query("DELETE FROM combo_items WHERE combo_id = $1", [
                id,
            ]);

            // Insert new items
            for (const item of items) {
                if (!item.item_id || !item.quantity || item.quantity <= 0) {
                    throw new Error(
                        "Each item must have valid item_id and quantity"
                    );
                }

                await client.query(
                    `INSERT INTO combo_items (combo_id, item_id, quantity) 
                     VALUES ($1, $2, $3)`,
                    [id, item.item_id, item.quantity]
                );
            }
        }

        // Commit transaction
        await client.query("COMMIT");

        // Fetch updated combo
        const finalCombo = await db.query(
            `SELECT 
                c.*,
                (c.price - c.make_price) as profit,
                ROUND(((c.price - c.make_price) / c.make_price * 100)::numeric, 2) as profit_percentage,
                COALESCE(SUM(ci.quantity * mi.make_price), 0) as total_items_make_price
            FROM combos c
            LEFT JOIN combo_items ci ON c.id = ci.combo_id
            LEFT JOIN menu_items mi ON ci.item_id = mi.id
            WHERE c.id = $1
            GROUP BY c.id`,
            [id]
        );

        const itemsResult = await db.query(
            `SELECT 
                ci.item_id,
                ci.quantity,
                mi.name as item_name,
                mi.make_price,
                mi.price,
                (ci.quantity * mi.make_price) as total_make_price,
                (ci.quantity * mi.price) as total_price
            FROM combo_items ci
            JOIN menu_items mi ON ci.item_id = mi.id
            WHERE ci.combo_id = $1`,
            [id]
        );

        res.json({
            success: true,
            message: "Combo updated successfully",
            data: {
                ...finalCombo.rows[0],
                items: itemsResult.rows,
            },
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error updating combo:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update combo",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/combos/{id}:
 *   delete:
 *     summary: Delete a combo
 *     tags: [Combos]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Combo ID
 *     responses:
 *       200:
 *         description: Combo deleted successfully
 *       404:
 *         description: Combo not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { id } = req.params;

        // Check if combo exists
        const checkResult = await client.query(
            "SELECT * FROM combos WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Combo not found",
            });
        }

        // Start transaction
        await client.query("BEGIN");

        // Delete combo items first (due to foreign key constraint)
        await client.query("DELETE FROM combo_items WHERE combo_id = $1", [id]);

        // Delete combo
        await client.query("DELETE FROM combos WHERE id = $1", [id]);

        // Commit transaction
        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Combo deleted successfully",
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error deleting combo:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete combo",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

module.exports = router;
