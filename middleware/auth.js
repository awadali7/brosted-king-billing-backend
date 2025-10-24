// middleware/auth.js
const jwt = require("jsonwebtoken");

const JWT_SECRET =
    process.env.JWT_SECRET || "your-secret-key-change-this-in-production";

/**
 * Middleware to verify JWT token
 */
const authenticateToken = (req, res, next) => {
    try {
        // Get token from header
        const authHeader = req.headers["authorization"];
        const token = authHeader && authHeader.split(" ")[1]; // Bearer TOKEN

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Access token required",
            });
        }

        // Verify token
        jwt.verify(token, JWT_SECRET, (err, user) => {
            if (err) {
                return res.status(403).json({
                    success: false,
                    message: "Invalid or expired token",
                });
            }

            req.user = user;
            next();
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            message: "Authentication error",
            error: error.message,
        });
    }
};

/**
 * Middleware to check if user has admin role
 */
const requireAdmin = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    if (req.user.role !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required",
        });
    }

    next();
};

/**
 * Middleware to check if user has manager or admin role
 */
const requireManager = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    if (req.user.role !== "admin" && req.user.role !== "manager") {
        return res.status(403).json({
            success: false,
            message: "Manager or admin access required",
        });
    }

    next();
};

/**
 * Optional authentication - doesn't fail if no token
 */
const optionalAuth = (req, res, next) => {
    try {
        const authHeader = req.headers["authorization"];
        const token = authHeader && authHeader.split(" ")[1];

        if (token) {
            jwt.verify(token, JWT_SECRET, (err, user) => {
                if (!err) {
                    req.user = user;
                }
            });
        }
        next();
    } catch (error) {
        next();
    }
};

module.exports = {
    authenticateToken,
    requireAdmin,
    requireManager,
    optionalAuth,
    JWT_SECRET,
};
