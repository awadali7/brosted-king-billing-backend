// routes/auth/logoutRoutes.js
const express = require("express");
const router = express.Router();
const { authenticateToken } = require("../../middleware/auth");

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     security:
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
router.post("/", authenticateToken, async (req, res) => {
    try {
        // With JWT, logout is handled client-side by removing the token
        // We can add token to blacklist if needed for additional security

        // Optional: Log logout event
        // await db.query(
        //     'INSERT INTO user_activity_logs (user_id, action) VALUES ($1, $2)',
        //     [req.user.id, 'logout']
        // );

        res.json({
            success: true,
            message: "Logout successful",
            data: {
                message:
                    "Please remove the token from client-side storage (localStorage/sessionStorage)",
            },
        });
    } catch (error) {
        console.error("Error during logout:", error);
        res.status(500).json({
            success: false,
            message: "Logout failed",
            error: error.message,
        });
    }
});

module.exports = router;
