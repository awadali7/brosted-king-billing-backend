// server.js
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded files statically
app.use("/uploads", express.static("uploads"));

// Swagger Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Test route
app.get("/", (req, res) => {
    res.json({
        message: "Restaurant Billing API is running!",
        status: "success",
        documentation: "http://localhost:3000/api-docs",
    });
});

// Import routes
const authRoutes = require("./routes/authRoutes");
const categoryRoutes = require("./routes/categoryRoutes");
const itemRoutes = require("./routes/itemRoutes");
const comboRoutes = require("./routes/comboRoutes");
const billRoutes = require("./routes/billRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const incomeRoutes = require("./routes/incomeRoutes");
const expenseRoutes = require("./routes/expenseRoutes");
const reportsRoutes = require("./routes/reportsRoutes");
const menuRoutes = require("./routes/menuRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

// Use routes
app.use("/api/auth", authRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/items", itemRoutes);
app.use("/api/combos", comboRoutes);
app.use("/api/bills", billRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/income", incomeRoutes);
app.use("/api/expenses", expenseRoutes);
app.use("/api/reports", reportsRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/upload", uploadRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({
        error: "Something went wrong!",
        message: err.message,
    });
});

// Start server
// app.listen(PORT, "0.0.0.0", () => {
//     console.log(`🚀 Server is running on http://0.0.0.0:${PORT}`);
//     console.log(`📚 API Documentation: http://0.0.0.0:${PORT}/api-docs`);
//     console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
// });

// Start server
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    console.log(`📊 Environment: ${process.env.NODE_ENV || "development"}`);
});

module.exports = app;
