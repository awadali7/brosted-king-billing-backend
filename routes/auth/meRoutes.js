// routes/auth/meRoutes.js
const express = require("express");
const router = express.Router();
const db = require("../../config/database");
const { authenticateToken } = require("../../middleware/auth");

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user information
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: User information retrieved successfully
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
 *                   $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.get("/", authenticateToken, async (req, res) => {
    try {
        // Get fresh user data from database
        const result = await db.query(
            `SELECT id, username, email, full_name, role, is_active, created_at, updated_at, last_login
             FROM users
             WHERE id = $1`,
            [req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        const user = result.rows[0];

        res.json({
            success: true,
            message: "User information retrieved successfully",
            data: user,
        });
    } catch (error) {
        console.error("Error fetching user info:", error);
        res.status(500).json({
            success: false,
            message: "Failed to fetch user information",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/auth/me:
 *   put:
 *     summary: Update current user profile
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               full_name:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.put("/", authenticateToken, async (req, res) => {
    try {
        const { full_name, email } = req.body;

        // Validate email if provided
        if (email) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid email format",
                });
            }

            // Check if email is already used by another user
            const emailCheck = await db.query(
                "SELECT id FROM users WHERE email = $1 AND id != $2",
                [email, req.user.id]
            );

            if (emailCheck.rows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Email already in use",
                });
            }
        }

        // Update user
        const result = await db.query(
            `UPDATE users
             SET full_name = COALESCE($1, full_name),
                 email = COALESCE($2, email),
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $3
             RETURNING id, username, email, full_name, role, is_active, created_at, updated_at`,
            [full_name, email, req.user.id]
        );

        res.json({
            success: true,
            message: "Profile updated successfully",
            data: result.rows[0],
        });
    } catch (error) {
        console.error("Error updating profile:", error);
        res.status(500).json({
            success: false,
            message: "Failed to update profile",
            error: error.message,
        });
    }
});

module.exports = router;
