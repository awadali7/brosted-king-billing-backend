// routes/menuRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");

// Import QR route
const qrRoutes = require("./menu/qrRoutes");
router.use("/qr", qrRoutes);

/**
 * @swagger
 * components:
 *   schemas:
 *     PublicMenuItem:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         name:
 *           type: string
 *         description:
 *           type: string
 *         price:
 *           type: number
 *         category_id:
 *           type: integer
 *         category_name:
 *           type: string
 *         image_url:
 *           type: string
 *         is_available:
 *           type: boolean
 */

/**
 * @swagger
 * /api/menu:
 *   get:
 *     summary: Get public menu (for customers)
 *     tags: [Public Menu]
 *     parameters:
 *       - in: query
 *         name: category_id
 *         schema:
 *           type: integer
 *         description: Filter by category
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search in item names and descriptions
 *     responses:
 *       200:
 *         description: Public menu with available items
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const { category_id, search } = req.query;

        let query = `
            SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.category_id,
                mi.image_url,
                mi.is_available,
                c.name as category_name
            FROM menu_items mi
            LEFT JOIN categories c ON mi.category_id = c.id
            WHERE mi.is_available = true
        `;
        const params = [];

        // Filter by category
        if (category_id) {
            params.push(category_id);
            query += ` AND mi.category_id = $${params.length}`;
        }

        // Search functionality
        if (search && search.trim() !== "") {
            params.push(`%${search.trim()}%`);
            query += ` AND (mi.name ILIKE $${params.length} OR mi.description ILIKE $${params.length})`;
        }

        query += " ORDER BY c.name, mi.name";

        const result = await db.query(query, params);

        // Group items by category
        const categorizedMenu = {};
        result.rows.forEach((item) => {
            const categoryName = item.category_name || "Uncategorized";
            if (!categorizedMenu[categoryName]) {
                categorizedMenu[categoryName] = {
                    category_id: item.category_id,
                    category_name: categoryName,
                    items: [],
                };
            }
            categorizedMenu[categoryName].items.push({
                id: item.id,
                name: item.name,
                description: item.description,
                price: parseFloat(item.price),
                image_url: item.image_url,
            });
        });

        // Convert to array
        const menuCategories = Object.values(categorizedMenu);

        res.json({
            success: true,
            message: "Menu retrieved successfully",
            data: {
                categories: menuCategories,
                total_items: result.rows.length,
            },
        });
    } catch (error) {
        console.error("Error fetching public menu:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch menu",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/categories:
 *   get:
 *     summary: Get all menu categories (for public menu navigation)
 *     tags: [Public Menu]
 *     responses:
 *       200:
 *         description: List of categories with item counts
 *       500:
 *         description: Server error
 */
router.get("/categories", async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                c.id,
                c.name,
                c.description,
                COUNT(mi.id) as item_count
             FROM categories c
             LEFT JOIN menu_items mi ON c.id = mi.category_id AND mi.is_available = true
             GROUP BY c.id, c.name, c.description
             HAVING COUNT(mi.id) > 0
             ORDER BY c.name`
        );

        res.json({
            success: true,
            message: "Categories retrieved successfully",
            data: result.rows,
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error fetching menu categories:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/item/{id}:
 *   get:
 *     summary: Get single menu item details (for public view)
 *     tags: [Public Menu]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Item ID
 *     responses:
 *       200:
 *         description: Item details
 *       404:
 *         description: Item not found or unavailable
 *       500:
 *         description: Server error
 */
router.get("/item/:id", async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            `SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.category_id,
                mi.image_url,
                c.name as category_name
             FROM menu_items mi
             LEFT JOIN categories c ON mi.category_id = c.id
             WHERE mi.id = $1 AND mi.is_available = true`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Item not found or unavailable",
            });
        }

        res.json({
            success: true,
            message: "Item retrieved successfully",
            data: {
                id: result.rows[0].id,
                name: result.rows[0].name,
                description: result.rows[0].description,
                price: parseFloat(result.rows[0].price),
                category_name: result.rows[0].category_name,
                image_url: result.rows[0].image_url,
            },
        });
    } catch (error) {
        console.error("Error fetching menu item:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch item",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/combos:
 *   get:
 *     summary: Get available combos (for public menu)
 *     tags: [Public Menu]
 *     responses:
 *       200:
 *         description: List of available combos
 *       500:
 *         description: Server error
 */
router.get("/combos", async (req, res) => {
    try {
        const result = await db.query(
            `SELECT 
                id,
                name,
                description,
                price,
                image_url
             FROM combos
             WHERE is_available = true
             ORDER BY name`
        );

        // Get items for each combo
        const combosWithItems = await Promise.all(
            result.rows.map(async (combo) => {
                const itemsResult = await db.query(
                    `SELECT 
                        ci.item_id,
                        mi.name as item_name,
                        ci.quantity
                     FROM combo_items ci
                     JOIN menu_items mi ON ci.item_id = mi.id
                     WHERE ci.combo_id = $1
                     ORDER BY mi.name`,
                    [combo.id]
                );

                return {
                    id: combo.id,
                    name: combo.name,
                    description: combo.description,
                    price: parseFloat(combo.price),
                    image_url: combo.image_url,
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
 * /api/menu/featured:
 *   get:
 *     summary: Get featured/popular items
 *     tags: [Public Menu]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Number of items to return
 *     responses:
 *       200:
 *         description: List of popular items based on sales
 *       500:
 *         description: Server error
 */
router.get("/featured", async (req, res) => {
    try {
        const { limit = 10 } = req.query;

        // Get most sold items in last 30 days
        const result = await db.query(
            `SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                c.name as category_name,
                SUM(bi.quantity) as total_sold
             FROM menu_items mi
             LEFT JOIN categories c ON mi.category_id = c.id
             LEFT JOIN bill_items bi ON mi.id = bi.item_id AND bi.item_type = 'menu_item'
             LEFT JOIN bills b ON bi.bill_id = b.id 
                AND b.payment_status = 'paid' 
                AND b.created_at >= CURRENT_DATE - INTERVAL '30 days'
             WHERE mi.is_available = true
             GROUP BY mi.id, mi.name, mi.description, mi.price, mi.image_url, c.name
             ORDER BY total_sold DESC NULLS LAST, mi.name
             LIMIT $1`,
            [parseInt(limit)]
        );

        res.json({
            success: true,
            message: "Featured items retrieved successfully",
            data: result.rows.map((item) => ({
                id: item.id,
                name: item.name,
                description: item.description,
                price: parseFloat(item.price),
                category_name: item.category_name,
                image_url: item.image_url,
                total_sold: parseInt(item.total_sold) || 0,
            })),
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error fetching featured items:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch featured items",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/search:
 *   get:
 *     summary: Search menu items
 *     tags: [Public Menu]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query
 *     responses:
 *       200:
 *         description: Search results
 *       400:
 *         description: Search query required
 *       500:
 *         description: Server error
 */
router.get("/search", async (req, res) => {
    try {
        const { q } = req.query;

        if (!q || q.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Search query is required",
            });
        }

        const searchTerm = `%${q.trim()}%`;

        const result = await db.query(
            `SELECT 
                mi.id,
                mi.name,
                mi.description,
                mi.price,
                mi.image_url,
                c.name as category_name
             FROM menu_items mi
             LEFT JOIN categories c ON mi.category_id = c.id
             WHERE mi.is_available = true
               AND (mi.name ILIKE $1 OR mi.description ILIKE $1 OR c.name ILIKE $1)
             ORDER BY mi.name
             LIMIT 50`,
            [searchTerm]
        );

        res.json({
            success: true,
            message: "Search completed successfully",
            data: result.rows.map((item) => ({
                id: item.id,
                name: item.name,
                description: item.description,
                price: parseFloat(item.price),
                category_name: item.category_name,
                image_url: item.image_url,
            })),
            count: result.rows.length,
        });
    } catch (error) {
        console.error("Error searching menu:", error);
        res.status(500).json({
            success: false,
            message: "Failed to search menu",
            error: error.message,
        });
    }
});

module.exports = router;
