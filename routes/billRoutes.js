// routes/billRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { sendBillEmail } = require("../services/emailService");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     Bill:
 *       type: object
 *       required:
 *         - customer_name
 *         - items
 *       properties:
 *         id:
 *           type: integer
 *           description: Auto-generated bill ID
 *         bill_number:
 *           type: string
 *           description: Unique bill number
 *         customer_name:
 *           type: string
 *           description: Customer name
 *         customer_phone:
 *           type: string
 *           description: Customer phone number
 *         customer_email:
 *           type: string
 *           description: Customer email
 *         subtotal:
 *           type: number
 *           format: float
 *           description: Subtotal before tax and discount
 *         discount_percentage:
 *           type: number
 *           format: float
 *           description: Discount percentage
 *         discount_amount:
 *           type: number
 *           format: float
 *           description: Discount amount
 *         tax_percentage:
 *           type: number
 *           format: float
 *           description: Tax percentage
 *         tax_amount:
 *           type: number
 *           format: float
 *           description: Tax amount
 *         total_amount:
 *           type: number
 *           format: float
 *           description: Final total amount
 *         payment_method:
 *           type: string
 *           enum: [cash, card, upi, other]
 *           description: Payment method
 *         payment_status:
 *           type: string
 *           enum: [paid, pending, cancelled]
 *           description: Payment status
 *         notes:
 *           type: string
 *           description: Additional notes
 *         created_at:
 *           type: string
 *           format: date-time
 *         updated_at:
 *           type: string
 *           format: date-time
 *         items:
 *           type: array
 *           description: Items in the bill
 *           items:
 *             type: object
 *             properties:
 *               item_id:
 *                 type: integer
 *               item_name:
 *                 type: string
 *               item_type:
 *                 type: string
 *                 enum: [menu_item, combo]
 *               quantity:
 *                 type: integer
 *               unit_price:
 *                 type: number
 *               total_price:
 *                 type: number
 */

/**
 * @swagger
 * /api/bills:
 *   get:
 *     summary: Get all bills
 *     tags: [Bills]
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
 *         name: payment_status
 *         schema:
 *           type: string
 *           enum: [paid, pending, cancelled]
 *         description: Filter by payment status
 *       - in: query
 *         name: start_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter bills from this date
 *       - in: query
 *         name: end_date
 *         schema:
 *           type: string
 *           format: date
 *         description: Filter bills until this date
 *     responses:
 *       200:
 *         description: List of bills
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const {
            page = 1,
            limit = 20,
            payment_status,
            start_date,
            end_date,
        } = req.query;

        const offset = (parseInt(page) - 1) * parseInt(limit);

        let query = `
            SELECT 
                b.*,
                COUNT(*) OVER() as total_count
            FROM bills b
            WHERE 1=1
        `;
        const params = [];

        // Filter by payment status
        if (payment_status) {
            params.push(payment_status);
            query += ` AND b.payment_status = $${params.length}`;
        }

        // Filter by date range
        if (start_date) {
            params.push(start_date);
            query += ` AND DATE(b.created_at) >= $${params.length}`;
        }

        if (end_date) {
            params.push(end_date);
            query += ` AND DATE(b.created_at) <= $${params.length}`;
        }

        query += ` ORDER BY b.id DESC`;

        // Add pagination
        params.push(parseInt(limit));
        query += ` LIMIT $${params.length}`;

        params.push(offset);
        query += ` OFFSET $${params.length}`;

        const result = await db.query(query, params);

        const totalCount =
            result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
        const totalPages = Math.ceil(totalCount / parseInt(limit));

        // Fetch items for each bill
        const billsWithItems = await Promise.all(
            result.rows.map(async (bill) => {
                const itemsResult = await db.query(
                    `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
                    [bill.id]
                );

                const { total_count, ...billData } = bill;
                return {
                    ...billData,
                    items: itemsResult.rows,
                };
            })
        );

        res.json({
            success: true,
            message: "Bills retrieved successfully",
            data: billsWithItems,
            pagination: {
                current_page: parseInt(page),
                total_pages: totalPages,
                total_items: totalCount,
                items_per_page: parseInt(limit),
            },
        });
    } catch (error) {
        console.error("Error fetching bills:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch bills",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/bills/today:
 *   get:
 *     summary: Get today's bills
 *     tags: [Bills]
 *     responses:
 *       200:
 *         description: Today's bills with summary
 *       500:
 *         description: Server error
 */
router.get("/today", authenticateToken, async (req, res) => {
    try {
        // Get today's bills
        const billsResult = await db.query(
            `SELECT b.*
             FROM bills b
             WHERE DATE(b.created_at) = CURRENT_DATE
             ORDER BY b.id DESC`
        );

        // Fetch items for each bill
        const billsWithItems = await Promise.all(
            billsResult.rows.map(async (bill) => {
                const itemsResult = await db.query(
                    `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
                    [bill.id]
                );

                return {
                    ...bill,
                    items: itemsResult.rows,
                };
            })
        );

        // Calculate summary
        const summary = await db.query(
            `SELECT 
                COUNT(*) as total_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END), 0) as total_revenue,
                COALESCE(SUM(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END), 0) as paid_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'pending' THEN 1 ELSE 0 END), 0) as pending_bills,
                COALESCE(SUM(CASE WHEN payment_status = 'cancelled' THEN 1 ELSE 0 END), 0) as cancelled_bills,
                COALESCE(AVG(CASE WHEN payment_status = 'paid' THEN total_amount END), 0) as average_bill_amount
             FROM bills
             WHERE DATE(created_at) = CURRENT_DATE`
        );

        res.json({
            success: true,
            message: "Today's bills retrieved successfully",
            data: billsWithItems,
            summary: summary.rows[0],
            count: billsResult.rows.length,
        });
    } catch (error) {
        console.error("Error fetching today's bills:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch today's bills",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/bills/search:
 *   get:
 *     summary: Search bills
 *     tags: [Bills]
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *         description: Search query (bill number, customer name, or phone)
 *     responses:
 *       200:
 *         description: Search results
 *       400:
 *         description: Search query required
 *       500:
 *         description: Server error
 */
router.get("/search", authenticateToken, async (req, res) => {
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
            `SELECT b.*
             FROM bills b
             WHERE 
                b.bill_number ILIKE $1 OR
                b.customer_name ILIKE $1 OR
                b.customer_phone ILIKE $1 OR
                b.customer_email ILIKE $1
             ORDER BY b.id DESC
             LIMIT 50`,
            [searchTerm]
        );

        // Fetch items for each bill
        const billsWithItems = await Promise.all(
            result.rows.map(async (bill) => {
                const itemsResult = await db.query(
                    `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
                    [bill.id]
                );

                return {
                    ...bill,
                    items: itemsResult.rows,
                };
            })
        );

        res.json({
            success: true,
            message: "Search completed successfully",
            data: billsWithItems,
            count: billsWithItems.length,
        });
    } catch (error) {
        console.error("Error searching bills:", error);
        res.status(500).json({
            success: false,
            message: "Failed to search bills",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/bills/{id}:
 *   get:
 *     summary: Get a bill by ID
 *     tags: [Bills]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bill ID
 *     responses:
 *       200:
 *         description: Bill details
 *       404:
 *         description: Bill not found
 *       500:
 *         description: Server error
 */
router.get("/:id", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const billResult = await db.query(`SELECT * FROM bills WHERE id = $1`, [
            id,
        ]);

        if (billResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bill not found",
            });
        }

        // Fetch bill items
        const itemsResult = await db.query(
            `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
            [id]
        );

        const bill = {
            ...billResult.rows[0],
            items: itemsResult.rows,
        };

        res.json({
            success: true,
            message: "Bill retrieved successfully",
            data: bill,
        });
    } catch (error) {
        console.error("Error fetching bill:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch bill",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/bills:
 *   post:
 *     summary: Create a new bill
 *     tags: [Bills]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - customer_name
 *               - items
 *             properties:
 *               customer_name:
 *                 type: string
 *                 example: John Doe
 *               customer_phone:
 *                 type: string
 *                 example: +919876543210
 *               customer_email:
 *                 type: string
 *                 example: john@example.com
 *               discount_percentage:
 *                 type: number
 *                 example: 10
 *               tax_percentage:
 *                 type: number
 *                 example: 5
 *               payment_method:
 *                 type: string
 *                 enum: [cash, card, upi, other]
 *                 example: cash
 *               notes:
 *                 type: string
 *               items:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     item_id:
 *                       type: integer
 *                       example: 1
 *                     item_type:
 *                       type: string
 *                       enum: [menu_item, combo]
 *                       example: menu_item
 *                     quantity:
 *                       type: integer
 *                       example: 2
 *     responses:
 *       201:
 *         description: Bill created successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const {
            customer_name,
            customer_phone,
            customer_email,
            discount_amount = 0,
            tax_percentage,
            payment_method = "cash",
            split_payments,
            notes,
            bill_date,
            items,
        } = req.body;

        // Get tax percentage from settings if not provided
        let finalTaxPercentage = tax_percentage;
        if (finalTaxPercentage === undefined || finalTaxPercentage === null) {
            const taxSettingResult = await client.query(
                `SELECT setting_value FROM settings WHERE setting_key = 'tax_percentage'`
            );

            if (taxSettingResult.rows.length > 0) {
                finalTaxPercentage =
                    parseFloat(taxSettingResult.rows[0].setting_value) || 0;
            } else {
                finalTaxPercentage = 0;
            }
        }

        // Validation
        if (!customer_name || customer_name.trim() === "") {
            return res.status(400).json({
                success: false,
                message: "Customer name is required",
            });
        }

        if (!items || !Array.isArray(items) || items.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one item is required",
            });
        }

        // Validate items and calculate prices
        let subtotal = 0;
        const validatedItems = [];

        for (const item of items) {
            if (
                !item.item_id ||
                !item.item_type ||
                !item.quantity ||
                item.quantity <= 0
            ) {
                return res.status(400).json({
                    success: false,
                    message:
                        "Each item must have item_id, item_type, and valid quantity",
                });
            }

            let itemData;
            let unitPrice;

            // Fetch item details based on type
            if (item.item_type === "menu_item") {
                const result = await client.query(
                    "SELECT id, name, price FROM menu_items WHERE id = $1 AND is_available = true",
                    [item.item_id]
                );

                if (result.rows.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Menu item with ID ${item.item_id} not found or unavailable`,
                    });
                }

                itemData = result.rows[0];
                unitPrice = parseFloat(itemData.price);
            } else if (item.item_type === "combo") {
                const result = await client.query(
                    "SELECT id, name, price FROM combos WHERE id = $1 AND is_available = true",
                    [item.item_id]
                );

                if (result.rows.length === 0) {
                    return res.status(400).json({
                        success: false,
                        message: `Combo with ID ${item.item_id} not found or unavailable`,
                    });
                }

                itemData = result.rows[0];
                unitPrice = parseFloat(itemData.price);
            } else {
                return res.status(400).json({
                    success: false,
                    message: "Item type must be either 'menu_item' or 'combo'",
                });
            }

            const totalPrice = unitPrice * item.quantity;
            subtotal += totalPrice;

            validatedItems.push({
                item_id: item.item_id,
                item_type: item.item_type,
                item_name: itemData.name,
                quantity: item.quantity,
                unit_price: unitPrice,
                total_price: totalPrice,
            });
        }

        // Calculate discount, tax, and total
        const discountAmount = parseFloat(discount_amount) || 0;
        const amountAfterDiscount = subtotal - discountAmount;
        const taxAmount =
            (amountAfterDiscount * parseFloat(finalTaxPercentage)) / 100;
        const totalAmount = amountAfterDiscount + taxAmount;

        // Generate bill number
        const billNumberResult = await client.query(
            `SELECT COALESCE(MAX(CAST(SUBSTRING(bill_number FROM 6) AS INTEGER)), 0) + 1 as next_number
             FROM bills
             WHERE bill_number LIKE 'BILL-%'`
        );
        const nextNumber = billNumberResult.rows[0].next_number;
        const billNumber = `BILL-${String(nextNumber).padStart(6, "0")}`;

        // Start transaction
        await client.query("BEGIN");

        // Resolve split amounts (only meaningful when payment_method = 'split')
        const splitCash  = payment_method === "split" ? (parseFloat(split_payments?.cash)  || 0) : 0;
        const splitUpi   = payment_method === "split" ? (parseFloat(split_payments?.upi)   || 0) : 0;
        const splitCard  = payment_method === "split" ? (parseFloat(split_payments?.card)  || 0) : 0;
        const splitOther = payment_method === "split" ? (parseFloat(split_payments?.other) || 0) : 0;

        const billCreatedAt = bill_date ? new Date(bill_date) : new Date();

        // Insert bill
        const billResult = await client.query(
            `INSERT INTO bills (
                bill_number, customer_name, customer_phone, customer_email,
                subtotal, discount_percentage, discount_amount,
                tax_percentage, tax_amount, total_amount,
                payment_method, payment_status, notes,
                split_cash_amount, split_upi_amount, split_card_amount, split_other_amount,
                created_at
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
            RETURNING *`,
            [
                billNumber,
                customer_name.trim(),
                customer_phone || null,
                customer_email || null,
                subtotal,
                0,
                discountAmount,
                finalTaxPercentage,
                taxAmount,
                totalAmount,
                payment_method,
                "paid",
                notes || null,
                splitCash,
                splitUpi,
                splitCard,
                splitOther,
                billCreatedAt,
            ]
        );

        const billId = billResult.rows[0].id;

        // Insert bill items
        for (const item of validatedItems) {
            await client.query(
                `INSERT INTO bill_items (
                    bill_id, item_id, item_type, item_name,
                    quantity, unit_price, total_price
                ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                [
                    billId,
                    item.item_id,
                    item.item_type,
                    item.item_name,
                    item.quantity,
                    item.unit_price,
                    item.total_price,
                ]
            );
        }

        // Commit transaction
        await client.query("COMMIT");

        res.status(201).json({
            success: true,
            message: "Bill created successfully",
            data: {
                ...billResult.rows[0],
                items: validatedItems,
            },
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error creating bill:", error);
        res.status(500).json({
            success: false,
            message: "Failed to create bill",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/bills/{id}:
 *   put:
 *     summary: Update a bill
 *     tags: [Bills]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bill ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               payment_status:
 *                 type: string
 *                 enum: [paid, pending, cancelled]
 *               payment_method:
 *                 type: string
 *               notes:
 *                 type: string
 *     responses:
 *       200:
 *         description: Bill updated successfully
 *       404:
 *         description: Bill not found
 *       500:
 *         description: Server error
 */
router.put("/:id", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();
    try {
        const { id } = req.params;
        const {
            payment_status,
            payment_method,
            split_payments,
            notes,
            send_email,
            customer_name,
            customer_phone,
            customer_email,
            discount_amount,
            tax_percentage,
            bill_date,
            items,
        } = req.body;

        // Check if bill exists
        const checkResult = await client.query(
            "SELECT * FROM bills WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bill not found",
            });
        }

        const existing = checkResult.rows[0];

        await client.query("BEGIN");

        let updatedItems = null;

        // If items provided, recalculate all financials
        if (items && Array.isArray(items) && items.length > 0) {
            // Validate each item still exists and is available
            let subtotal = 0;
            const validatedItems = [];

            for (const item of items) {
                if (!item.item_id || !item.item_type || !item.quantity || item.quantity <= 0) {
                    await client.query("ROLLBACK");
                    return res.status(400).json({
                        success: false,
                        message: "Each item must have item_id, item_type, and valid quantity",
                    });
                }

                let itemData;
                if (item.item_type === "menu_item") {
                    const r = await client.query(
                        "SELECT id, name, price FROM menu_items WHERE id = $1",
                        [item.item_id]
                    );
                    if (r.rows.length === 0) {
                        await client.query("ROLLBACK");
                        return res.status(400).json({ success: false, message: `Menu item ${item.item_id} not found` });
                    }
                    itemData = r.rows[0];
                } else if (item.item_type === "combo") {
                    const r = await client.query(
                        "SELECT id, name, price FROM combos WHERE id = $1",
                        [item.item_id]
                    );
                    if (r.rows.length === 0) {
                        await client.query("ROLLBACK");
                        return res.status(400).json({ success: false, message: `Combo ${item.item_id} not found` });
                    }
                    itemData = r.rows[0];
                } else {
                    await client.query("ROLLBACK");
                    return res.status(400).json({ success: false, message: "item_type must be menu_item or combo" });
                }

                const unitPrice = parseFloat(itemData.price);
                const totalPrice = unitPrice * item.quantity;
                subtotal += totalPrice;

                validatedItems.push({
                    item_id: item.item_id,
                    item_type: item.item_type,
                    item_name: itemData.name,
                    quantity: item.quantity,
                    unit_price: unitPrice,
                    total_price: totalPrice,
                });
            }

            const finalDiscount = discount_amount !== undefined ? parseFloat(discount_amount) : parseFloat(existing.discount_amount);
            const finalTax = tax_percentage !== undefined ? parseFloat(tax_percentage) : parseFloat(existing.tax_percentage);

            const discountAmount = finalDiscount;
            const afterDiscount = subtotal - discountAmount;
            const taxAmount = (afterDiscount * finalTax) / 100;
            const totalAmount = afterDiscount + taxAmount;

            // Delete old items and re-insert
            await client.query("DELETE FROM bill_items WHERE bill_id = $1", [id]);
            for (const item of validatedItems) {
                await client.query(
                    `INSERT INTO bill_items (bill_id, item_id, item_type, item_name, quantity, unit_price, total_price)
                     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
                    [id, item.item_id, item.item_type, item.item_name, item.quantity, item.unit_price, item.total_price]
                );
            }

            await client.query(
                `UPDATE bills SET
                    customer_name    = COALESCE($1, customer_name),
                    customer_phone   = COALESCE($2, customer_phone),
                    customer_email   = COALESCE($3, customer_email),
                    payment_status   = COALESCE($4, payment_status),
                    payment_method   = COALESCE($5, payment_method),
                    notes            = COALESCE($6, notes),
                    subtotal         = $7,
                    discount_percentage = $8,
                    discount_amount  = $9,
                    tax_percentage   = $10,
                    tax_amount       = $11,
                    total_amount     = $12,
                    created_at       = COALESCE($13, created_at),
                    updated_at       = CURRENT_TIMESTAMP
                 WHERE id = $14`,
                [
                    customer_name || null,
                    customer_phone || null,
                    customer_email || null,
                    payment_status || null,
                    payment_method || null,
                    notes || null,
                    subtotal,
                    0,
                    discountAmount,
                    finalTax,
                    taxAmount,
                    totalAmount,
                    bill_date ? new Date(bill_date) : null,
                    id,
                ]
            );

            updatedItems = validatedItems;
        } else {
            // No items change — just update customer info, status, method, notes
            // Recalculate totals if discount or tax changed without new items
            if (discount_amount !== undefined || tax_percentage !== undefined) {
                const subtotal = parseFloat(existing.subtotal);
                const finalDiscount = discount_amount !== undefined ? parseFloat(discount_amount) : parseFloat(existing.discount_amount);
                const finalTax = tax_percentage !== undefined ? parseFloat(tax_percentage) : parseFloat(existing.tax_percentage);

                const discountAmount = finalDiscount;
                const afterDiscount = subtotal - discountAmount;
                const taxAmount = (afterDiscount * finalTax) / 100;
                const totalAmount = afterDiscount + taxAmount;

                await client.query(
                    `UPDATE bills SET
                        customer_name    = COALESCE($1, customer_name),
                        customer_phone   = COALESCE($2, customer_phone),
                        customer_email   = COALESCE($3, customer_email),
                        payment_status   = COALESCE($4, payment_status),
                        payment_method   = COALESCE($5, payment_method),
                        notes            = COALESCE($6, notes),
                        discount_percentage = $7,
                        discount_amount  = $8,
                        tax_percentage   = $9,
                        tax_amount       = $10,
                        total_amount     = $11,
                        created_at       = COALESCE($12, created_at),
                        updated_at       = CURRENT_TIMESTAMP
                     WHERE id = $13`,
                    [
                        customer_name || null,
                        customer_phone || null,
                        customer_email || null,
                        payment_status || null,
                        payment_method || null,
                        notes || null,
                        0,
                        discountAmount,
                        finalTax,
                        taxAmount,
                        totalAmount,
                        bill_date ? new Date(bill_date) : null,
                        id,
                    ]
                );
            } else {
                const finalMethod = payment_method || existing.payment_method;
                const updSplitCash  = finalMethod === "split" ? (parseFloat(split_payments?.cash)  || 0) : 0;
                const updSplitUpi   = finalMethod === "split" ? (parseFloat(split_payments?.upi)   || 0) : 0;
                const updSplitCard  = finalMethod === "split" ? (parseFloat(split_payments?.card)  || 0) : 0;
                const updSplitOther = finalMethod === "split" ? (parseFloat(split_payments?.other) || 0) : 0;

                await client.query(
                    `UPDATE bills SET
                        customer_name       = COALESCE($1, customer_name),
                        customer_phone      = COALESCE($2, customer_phone),
                        customer_email      = COALESCE($3, customer_email),
                        payment_status      = COALESCE($4, payment_status),
                        payment_method      = COALESCE($5, payment_method),
                        notes               = COALESCE($6, notes),
                        split_cash_amount   = $7,
                        split_upi_amount    = $8,
                        split_card_amount   = $9,
                        split_other_amount  = $10,
                        created_at          = COALESCE($11, created_at),
                        updated_at          = CURRENT_TIMESTAMP
                     WHERE id = $12`,
                    [
                        customer_name || null,
                        customer_phone || null,
                        customer_email || null,
                        payment_status || null,
                        payment_method || null,
                        notes || null,
                        updSplitCash,
                        updSplitUpi,
                        updSplitCard,
                        updSplitOther,
                        bill_date ? new Date(bill_date) : null,
                        id,
                    ]
                );
            }
        }

        await client.query("COMMIT");

        // Fetch updated bill
        const result = await client.query("SELECT * FROM bills WHERE id = $1", [id]);
        const itemsResult = await client.query(
            "SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id",
            [id]
        );

        const billData = {
            ...result.rows[0],
            items: itemsResult.rows,
        };

        let emailResult = null;
        if (send_email === true && result.rows[0].customer_email) {
            emailResult = await sendBillEmail(parseInt(id));
        }

        res.json({
            success: true,
            message: "Bill updated successfully",
            data: billData,
            email: emailResult,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error updating bill:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update bill",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/bills/{id}:
 *   delete:
 *     summary: Delete a bill
 *     tags: [Bills]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bill ID
 *     responses:
 *       200:
 *         description: Bill deleted successfully
 *       404:
 *         description: Bill not found
 *       500:
 *         description: Server error
 */
router.delete("/:id", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { id } = req.params;

        // Check if bill exists
        const checkResult = await client.query(
            "SELECT * FROM bills WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bill not found",
            });
        }

        // Start transaction
        await client.query("BEGIN");

        // Delete bill items first
        await client.query("DELETE FROM bill_items WHERE bill_id = $1", [id]);

        // Delete bill
        await client.query("DELETE FROM bills WHERE id = $1", [id]);

        // Commit transaction
        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Bill deleted successfully",
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error deleting bill:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete bill",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

/**
 * @swagger
 * /api/bills/{id}/print:
 *   get:
 *     summary: Get bill for printing
 *     tags: [Bills]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bill ID
 *     responses:
 *       200:
 *         description: Bill print data
 *       404:
 *         description: Bill not found
 *       500:
 *         description: Server error
 */
router.get("/:id/print", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        const billResult = await db.query(`SELECT * FROM bills WHERE id = $1`, [
            id,
        ]);

        if (billResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bill not found",
            });
        }

        // Fetch bill items
        const itemsResult = await db.query(
            `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
            [id]
        );

        const bill = {
            ...billResult.rows[0],
            items: itemsResult.rows,
        };

        res.json({
            success: true,
            message: "Bill print data retrieved successfully",
            data: bill,
        });
    } catch (error) {
        console.error("Error fetching bill for print:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch bill for print",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/bills/{id}/send-email:
 *   post:
 *     summary: Send bill email to customer
 *     tags: [Bills]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         description: Bill ID
 *     responses:
 *       200:
 *         description: Email sent successfully
 *       400:
 *         description: Customer email not provided
 *       404:
 *         description: Bill not found
 *       500:
 *         description: Server error
 */
router.post("/:id/send-email", authenticateToken, async (req, res) => {
    try {
        const { id } = req.params;

        // Check if bill exists
        const checkResult = await db.query(
            "SELECT customer_email FROM bills WHERE id = $1",
            [id]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Bill not found",
            });
        }

        if (!checkResult.rows[0].customer_email) {
            return res.status(400).json({
                success: false,
                message: "Customer email not provided in bill",
            });
        }

        // Send email
        const emailResult = await sendBillEmail(parseInt(id));

        if (emailResult.success) {
            res.json({
                success: true,
                message: "Bill email sent successfully",
                data: emailResult,
            });
        } else {
            res.status(500).json({
                success: false,
                message: emailResult.message,
                error: emailResult.error,
            });
        }
    } catch (error) {
        console.error("Error sending bill email:", error);
        res.status(500).json({
            success: false,
            message: "Failed to send bill email",
            error: error.message,
        });
    }
});

module.exports = router;
