// routes/settingsRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../config/database");
const { authenticateToken } = require("../middleware/auth");

/**
 * @swagger
 * components:
 *   schemas:
 *     Settings:
 *       type: object
 *       properties:
 *         id:
 *           type: integer
 *         setting_key:
 *           type: string
 *           description: Setting identifier
 *         setting_value:
 *           type: string
 *           description: Setting value
 *         setting_type:
 *           type: string
 *           enum: [number, string, boolean]
 *           description: Data type of the setting
 *         description:
 *           type: string
 *           description: Setting description
 *         updated_at:
 *           type: string
 *           format: date-time
 */

/**
 * @swagger
 * /api/settings:
 *   get:
 *     summary: Get all settings
 *     tags: [Settings]
 *     responses:
 *       200:
 *         description: List of all settings
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        const result = await db.query(
            `SELECT * FROM settings ORDER BY setting_key`
        );

        // Format settings as key-value pairs
        const settings = {};
        result.rows.forEach((row) => {
            let value = row.setting_value;

            // Convert value based on type
            if (row.setting_type === "number") {
                value = parseFloat(value);
            } else if (row.setting_type === "boolean") {
                value = value === "true";
            }

            settings[row.setting_key] = {
                value: value,
                type: row.setting_type,
                description: row.description,
                updated_at: row.updated_at,
            };
        });

        res.json({
            success: true,
            message: "Settings retrieved successfully",
            data: settings,
        });
    } catch (error) {
        console.error("Error fetching settings:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch settings",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/settings/{key}:
 *   get:
 *     summary: Get a specific setting by key
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *         description: Setting key
 *     responses:
 *       200:
 *         description: Setting retrieved successfully
 *       404:
 *         description: Setting not found
 *       500:
 *         description: Server error
 */
router.get("/:key", authenticateToken, async (req, res) => {
    try {
        const { key } = req.params;

        const result = await db.query(
            `SELECT * FROM settings WHERE setting_key = $1`,
            [key]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Setting not found",
            });
        }

        const setting = result.rows[0];
        let value = setting.setting_value;

        // Convert value based on type
        if (setting.setting_type === "number") {
            value = parseFloat(value);
        } else if (setting.setting_type === "boolean") {
            value = value === "true";
        }

        res.json({
            success: true,
            message: "Setting retrieved successfully",
            data: {
                key: setting.setting_key,
                value: value,
                type: setting.setting_type,
                description: setting.description,
                updated_at: setting.updated_at,
            },
        });
    } catch (error) {
        console.error("Error fetching setting:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch setting",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/settings/{key}:
 *   put:
 *     summary: Update a setting
 *     tags: [Settings]
 *     parameters:
 *       - in: path
 *         name: key
 *         required: true
 *         schema:
 *           type: string
 *         description: Setting key
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - value
 *             properties:
 *               value:
 *                 oneOf:
 *                   - type: string
 *                   - type: number
 *                   - type: boolean
 *                 example: 5
 *     responses:
 *       200:
 *         description: Setting updated successfully
 *       404:
 *         description: Setting not found
 *       500:
 *         description: Server error
 */
router.put("/:key", authenticateToken, async (req, res) => {
    try {
        const { key } = req.params;
        const { value } = req.body;

        if (value === undefined || value === null) {
            return res.status(400).json({
                success: false,
                message: "Setting value is required",
            });
        }

        // Check if setting exists
        const checkResult = await db.query(
            `SELECT * FROM settings WHERE setting_key = $1`,
            [key]
        );

        if (checkResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Setting not found",
            });
        }

        const setting = checkResult.rows[0];

        // Validate value type
        if (setting.setting_type === "number" && isNaN(parseFloat(value))) {
            return res.status(400).json({
                success: false,
                message: "Setting value must be a number",
            });
        }

        if (setting.setting_type === "boolean" && typeof value !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "Setting value must be a boolean",
            });
        }

        // Special validation for tax_percentage
        if (key === "tax_percentage") {
            const numValue = parseFloat(value);
            if (numValue < 0 || numValue > 100) {
                return res.status(400).json({
                    success: false,
                    message: "Tax percentage must be between 0 and 100",
                });
            }
        }

        // Update setting
        const result = await db.query(
            `UPDATE settings 
             SET setting_value = $1, 
                 updated_at = CURRENT_TIMESTAMP 
             WHERE setting_key = $2 
             RETURNING *`,
            [String(value), key]
        );

        let updatedValue = result.rows[0].setting_value;

        // Convert value based on type
        if (result.rows[0].setting_type === "number") {
            updatedValue = parseFloat(updatedValue);
        } else if (result.rows[0].setting_type === "boolean") {
            updatedValue = updatedValue === "true";
        }

        res.json({
            success: true,
            message: "Setting updated successfully",
            data: {
                key: result.rows[0].setting_key,
                value: updatedValue,
                type: result.rows[0].setting_type,
                description: result.rows[0].description,
                updated_at: result.rows[0].updated_at,
            },
        });
    } catch (error) {
        console.error("Error updating setting:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update setting",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/settings/bulk:
 *   put:
 *     summary: Update multiple settings at once
 *     tags: [Settings]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               settings:
 *                 type: object
 *                 example:
 *                   tax_percentage: 5
 *                   restaurant_name: My Restaurant
 *                   enable_discount: true
 *     responses:
 *       200:
 *         description: Settings updated successfully
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.put("/bulk/update", authenticateToken, async (req, res) => {
    const client = await db.pool.connect();

    try {
        const { settings } = req.body;

        if (!settings || typeof settings !== "object") {
            return res.status(400).json({
                success: false,
                message: "Settings object is required",
            });
        }

        await client.query("BEGIN");

        const updated = [];

        for (const [key, value] of Object.entries(settings)) {
            // Check if setting exists
            const checkResult = await client.query(
                `SELECT * FROM settings WHERE setting_key = $1`,
                [key]
            );

            if (checkResult.rows.length > 0) {
                // Update setting
                const result = await client.query(
                    `UPDATE settings 
                     SET setting_value = $1, 
                         updated_at = CURRENT_TIMESTAMP 
                     WHERE setting_key = $2 
                     RETURNING *`,
                    [String(value), key]
                );

                updated.push({
                    key: result.rows[0].setting_key,
                    value: value,
                });
            }
        }

        await client.query("COMMIT");

        res.json({
            success: true,
            message: "Settings updated successfully",
            data: updated,
        });
    } catch (error) {
        await client.query("ROLLBACK");
        console.error("Error updating settings:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update settings",
            error: error.message,
        });
    } finally {
        client.release();
    }
});

module.exports = router;
