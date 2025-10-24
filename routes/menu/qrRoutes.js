// routes/menu/qrRoutes.js
const express = require("express");
const router = express.Router();
const QRCode = require("qrcode");

/**
 * @swagger
 * /api/menu/qr:
 *   get:
 *     summary: Generate QR code for menu access
 *     tags: [Public Menu - QR]
 *     parameters:
 *       - in: query
 *         name: table_number
 *         schema:
 *           type: string
 *         description: Table number to include in QR code
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *           default: 300
 *         description: QR code size in pixels
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [png, svg, dataurl]
 *           default: png
 *         description: Output format
 *     responses:
 *       200:
 *         description: QR code generated
 *         content:
 *           image/png:
 *             schema:
 *               type: string
 *               format: binary
 *           image/svg+xml:
 *             schema:
 *               type: string
 *       500:
 *         description: Server error
 */
router.get("/", async (req, res) => {
    try {
        const { table_number, size = 300, format = "png" } = req.query;

        // Get the base URL from environment or request
        const baseUrl =
            process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;

        // Construct menu URL
        let menuUrl = `${baseUrl}/menu`;
        if (table_number) {
            menuUrl += `?table=${table_number}`;
        }

        const qrOptions = {
            width: parseInt(size),
            margin: 2,
            color: {
                dark: "#000000",
                light: "#FFFFFF",
            },
        };

        if (format === "svg") {
            // Generate SVG
            const svgString = await QRCode.toString(menuUrl, {
                ...qrOptions,
                type: "svg",
            });
            res.type("image/svg+xml");
            res.send(svgString);
        } else if (format === "dataurl") {
            // Generate data URL
            const dataUrl = await QRCode.toDataURL(menuUrl, qrOptions);
            res.json({
                success: true,
                message: "QR code generated successfully",
                data: {
                    qr_code: dataUrl,
                    menu_url: menuUrl,
                    table_number: table_number || null,
                },
            });
        } else {
            // Generate PNG buffer (default)
            const buffer = await QRCode.toBuffer(menuUrl, qrOptions);
            res.type("image/png");
            res.send(buffer);
        }
    } catch (error) {
        console.error("Error generating QR code:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate QR code",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/qr/download:
 *   get:
 *     summary: Download QR code as file
 *     tags: [Public Menu - QR]
 *     parameters:
 *       - in: query
 *         name: table_number
 *         schema:
 *           type: string
 *         description: Table number
 *       - in: query
 *         name: size
 *         schema:
 *           type: integer
 *           default: 500
 *         description: QR code size
 *       - in: query
 *         name: format
 *         schema:
 *           type: string
 *           enum: [png, svg]
 *           default: png
 *     responses:
 *       200:
 *         description: QR code file
 *       500:
 *         description: Server error
 */
router.get("/download", async (req, res) => {
    try {
        const { table_number, size = 500, format = "png" } = req.query;

        const baseUrl =
            process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;

        let menuUrl = `${baseUrl}/menu`;
        if (table_number) {
            menuUrl += `?table=${table_number}`;
        }

        const fileName = table_number
            ? `menu-qr-table-${table_number}.${format}`
            : `menu-qr.${format}`;

        const qrOptions = {
            width: parseInt(size),
            margin: 2,
            color: {
                dark: "#000000",
                light: "#FFFFFF",
            },
        };

        if (format === "svg") {
            const svgString = await QRCode.toString(menuUrl, {
                ...qrOptions,
                type: "svg",
            });
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${fileName}"`
            );
            res.type("image/svg+xml");
            res.send(svgString);
        } else {
            const buffer = await QRCode.toBuffer(menuUrl, qrOptions);
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${fileName}"`
            );
            res.type("image/png");
            res.send(buffer);
        }
    } catch (error) {
        console.error("Error generating QR code download:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate QR code",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/qr/bulk:
 *   post:
 *     summary: Generate multiple QR codes for different tables
 *     tags: [Public Menu - QR]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               table_numbers:
 *                 type: array
 *                 items:
 *                   type: string
 *                 example: ["1", "2", "3", "4", "5"]
 *               size:
 *                 type: integer
 *                 default: 300
 *               format:
 *                 type: string
 *                 enum: [dataurl, svg]
 *                 default: dataurl
 *     responses:
 *       200:
 *         description: Multiple QR codes generated
 *       400:
 *         description: Invalid input
 *       500:
 *         description: Server error
 */
router.post("/bulk", async (req, res) => {
    try {
        const { table_numbers, size = 300, format = "dataurl" } = req.body;

        if (!table_numbers || !Array.isArray(table_numbers)) {
            return res.status(400).json({
                success: false,
                message: "table_numbers array is required",
            });
        }

        if (table_numbers.length === 0) {
            return res.status(400).json({
                success: false,
                message: "At least one table number is required",
            });
        }

        if (table_numbers.length > 50) {
            return res.status(400).json({
                success: false,
                message: "Maximum 50 tables allowed per request",
            });
        }

        const baseUrl =
            process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;

        const qrOptions = {
            width: parseInt(size),
            margin: 2,
            color: {
                dark: "#000000",
                light: "#FFFFFF",
            },
        };

        const qrCodes = await Promise.all(
            table_numbers.map(async (tableNumber) => {
                const menuUrl = `${baseUrl}/menu?table=${tableNumber}`;

                let qrData;
                if (format === "svg") {
                    qrData = await QRCode.toString(menuUrl, {
                        ...qrOptions,
                        type: "svg",
                    });
                } else {
                    qrData = await QRCode.toDataURL(menuUrl, qrOptions);
                }

                return {
                    table_number: tableNumber,
                    menu_url: menuUrl,
                    qr_code: qrData,
                };
            })
        );

        res.json({
            success: true,
            message: `${qrCodes.length} QR codes generated successfully`,
            data: qrCodes,
        });
    } catch (error) {
        console.error("Error generating bulk QR codes:", error);
        res.status(500).json({
            success: false,
            message: "Failed to generate QR codes",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/menu/qr/info:
 *   get:
 *     summary: Get QR code generation info and preview
 *     tags: [Public Menu - QR]
 *     responses:
 *       200:
 *         description: QR code information
 */
router.get("/info", (req, res) => {
    const baseUrl =
        process.env.PUBLIC_URL || `${req.protocol}://${req.get("host")}`;

    res.json({
        success: true,
        message: "QR code generation information",
        data: {
            endpoints: {
                generate: "/api/menu/qr",
                download: "/api/menu/qr/download",
                bulk: "/api/menu/qr/bulk",
            },
            parameters: {
                table_number: "Optional - Table number to embed in URL",
                size: "Optional - QR code size in pixels (default: 300)",
                format: "Optional - Output format: png, svg, dataurl (default: png)",
            },
            examples: {
                basic: `${baseUrl}/api/menu/qr`,
                with_table: `${baseUrl}/api/menu/qr?table_number=5`,
                svg: `${baseUrl}/api/menu/qr?format=svg`,
                large: `${baseUrl}/api/menu/qr?size=500`,
                download: `${baseUrl}/api/menu/qr/download?table_number=1`,
            },
            menu_url_format: `${baseUrl}/menu?table=TABLE_NUMBER`,
            tips: [
                "Use format=dataurl for easy embedding in HTML/PDF",
                "Use format=svg for scalable vector graphics",
                "Use /download endpoint for file downloads",
                "Use /bulk for generating multiple QR codes at once",
                "Recommended size for print: 500-1000px",
                "Recommended size for screen: 300-500px",
            ],
        },
    });
});

module.exports = router;
