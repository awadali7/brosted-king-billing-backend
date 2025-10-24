// config/swagger.js
const swaggerJsdoc = require("swagger-jsdoc");

const options = {
    definition: {
        openapi: "3.0.0",
        info: {
            title: "Restaurant Billing API",
            version: "1.0.0",
            description:
                "A complete restaurant billing and management system API",
            contact: {
                name: "API Support",
                email: "support@restaurant.com",
            },
        },
        servers: [
            {
                url: "http://localhost:3000",
                description: "Development server",
            },
        ],
        tags: [
            {
                name: "Categories",
                description: "Menu category management",
            },
        ],
    },
    apis: ["./routes/*.js"], // Path to route files for documentation
};

const swaggerSpec = swaggerJsdoc(options);

module.exports = swaggerSpec;
