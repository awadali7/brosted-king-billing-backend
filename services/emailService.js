// services/emailService.js
const nodemailer = require("nodemailer");
const PDFDocument = require("pdfkit");
const db = require("../config/database");

// Create reusable transporter
const createTransporter = async () => {
    // Get email settings from database
    const settingsResult = await db.query(
        `SELECT setting_key, setting_value 
         FROM settings 
         WHERE setting_key IN ('smtp_host', 'smtp_port', 'smtp_user', 'smtp_password', 'smtp_from_email', 'smtp_from_name')`
    );

    const settings = {};
    settingsResult.rows.forEach((row) => {
        settings[row.setting_key] = row.setting_value;
    });

    return nodemailer.createTransporter({
        host: settings.smtp_host || process.env.SMTP_HOST,
        port: parseInt(settings.smtp_port || process.env.SMTP_PORT || 587),
        secure: parseInt(settings.smtp_port || 587) === 465,
        auth: {
            user: settings.smtp_user || process.env.SMTP_USER,
            pass: settings.smtp_password || process.env.SMTP_PASSWORD,
        },
    });
};

// Generate Bill PDF
const generateBillPDF = async (billData, restaurantSettings) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({ margin: 50, size: "A4" });
            const chunks = [];

            // Collect PDF chunks
            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);

            // Header - Restaurant Info
            doc.fontSize(24)
                .font("Helvetica-Bold")
                .text(restaurantSettings.restaurant_name || "Restaurant", {
                    align: "center",
                });

            doc.fontSize(10)
                .font("Helvetica")
                .text(restaurantSettings.restaurant_address || "", {
                    align: "center",
                })
                .text(
                    `Phone: ${
                        restaurantSettings.restaurant_phone || ""
                    } | Email: ${restaurantSettings.restaurant_email || ""}`,
                    { align: "center" }
                )
                .moveDown();

            // Divider line
            doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke().moveDown();

            // Bill Details
            doc.fontSize(18)
                .font("Helvetica-Bold")
                .text("INVOICE", { align: "center" })
                .moveDown();

            // Bill Info in two columns
            const leftColumn = 50;
            const rightColumn = 350;
            const startY = doc.y;

            doc.fontSize(10).font("Helvetica");

            // Left column - Customer info
            doc.text("Bill To:", leftColumn, startY, { continued: false });
            doc.font("Helvetica-Bold")
                .text(billData.customer_name, leftColumn, doc.y)
                .font("Helvetica");

            if (billData.customer_phone) {
                doc.text(
                    `Phone: ${billData.customer_phone}`,
                    leftColumn,
                    doc.y
                );
            }
            if (billData.customer_email) {
                doc.text(
                    `Email: ${billData.customer_email}`,
                    leftColumn,
                    doc.y
                );
            }

            // Right column - Bill info
            doc.text("Bill Number:", rightColumn, startY);
            doc.font("Helvetica-Bold")
                .text(billData.bill_number, rightColumn + 100, startY)
                .font("Helvetica");

            doc.text("Date:", rightColumn, doc.y - 12);
            doc.text(
                new Date(billData.created_at).toLocaleDateString("en-IN", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                }),
                rightColumn + 100,
                doc.y - 12
            );

            doc.text("Payment Method:", rightColumn, doc.y);
            doc.text(
                billData.payment_method.toUpperCase(),
                rightColumn + 100,
                doc.y - 12
            );

            doc.text("Status:", rightColumn, doc.y);
            doc.font("Helvetica-Bold")
                .text(
                    billData.payment_status.toUpperCase(),
                    rightColumn + 100,
                    doc.y - 12
                )
                .font("Helvetica");

            doc.moveDown(2);

            // Items Table
            const tableTop = doc.y;
            const itemCodeX = 50;
            const descriptionX = 150;
            const quantityX = 350;
            const priceX = 420;
            const amountX = 490;

            // Table header
            doc.fontSize(10).font("Helvetica-Bold").fillColor("#333333");

            doc.text("#", itemCodeX, tableTop)
                .text("Description", descriptionX, tableTop)
                .text("Qty", quantityX, tableTop)
                .text("Price", priceX, tableTop)
                .text("Amount", amountX, tableTop);

            // Draw line under header
            doc.moveTo(50, tableTop + 15)
                .lineTo(550, tableTop + 15)
                .stroke();

            // Table rows
            doc.font("Helvetica").fillColor("#000000");
            let yPosition = tableTop + 25;

            billData.items.forEach((item, index) => {
                if (yPosition > 700) {
                    doc.addPage();
                    yPosition = 50;
                }

                doc.fontSize(9)
                    .text(index + 1, itemCodeX, yPosition)
                    .text(
                        item.item_name +
                            (item.item_type === "combo" ? " (Combo)" : ""),
                        descriptionX,
                        yPosition,
                        { width: 180 }
                    )
                    .text(item.quantity, quantityX, yPosition)
                    .text(
                        `${
                            restaurantSettings.currency_symbol || "₹"
                        }${parseFloat(item.unit_price).toFixed(2)}`,
                        priceX,
                        yPosition
                    )
                    .text(
                        `${
                            restaurantSettings.currency_symbol || "₹"
                        }${parseFloat(item.total_price).toFixed(2)}`,
                        amountX,
                        yPosition
                    );

                yPosition += 20;
            });

            // Draw line before totals
            yPosition += 10;
            doc.moveTo(50, yPosition).lineTo(550, yPosition).stroke();

            // Totals section
            yPosition += 20;
            const totalsX = 400;

            doc.fontSize(10);

            // Subtotal
            doc.text("Subtotal:", totalsX, yPosition);
            doc.text(
                `${restaurantSettings.currency_symbol || "₹"}${parseFloat(
                    billData.subtotal
                ).toFixed(2)}`,
                amountX,
                yPosition
            );
            yPosition += 20;

            // Discount
            if (parseFloat(billData.discount_amount) > 0) {
                doc.text(
                    `Discount (${billData.discount_percentage}%):`,
                    totalsX,
                    yPosition
                );
                doc.text(
                    `-${restaurantSettings.currency_symbol || "₹"}${parseFloat(
                        billData.discount_amount
                    ).toFixed(2)}`,
                    amountX,
                    yPosition
                );
                yPosition += 20;
            }

            // Tax
            if (parseFloat(billData.tax_amount) > 0) {
                doc.text(
                    `Tax (${billData.tax_percentage}%):`,
                    totalsX,
                    yPosition
                );
                doc.text(
                    `${restaurantSettings.currency_symbol || "₹"}${parseFloat(
                        billData.tax_amount
                    ).toFixed(2)}`,
                    amountX,
                    yPosition
                );
                yPosition += 20;
            }

            // Draw line before grand total
            doc.moveTo(totalsX - 10, yPosition)
                .lineTo(550, yPosition)
                .stroke();
            yPosition += 10;

            // Grand Total
            doc.fontSize(12).font("Helvetica-Bold");
            doc.text("Total:", totalsX, yPosition);
            doc.text(
                `${restaurantSettings.currency_symbol || "₹"}${parseFloat(
                    billData.total_amount
                ).toFixed(2)}`,
                amountX,
                yPosition
            );

            // Notes
            if (billData.notes) {
                yPosition += 40;
                doc.fontSize(10).font("Helvetica-Bold");
                doc.text("Notes:", 50, yPosition);
                doc.font("Helvetica").text(billData.notes, 50, yPosition + 15, {
                    width: 500,
                });
            }

            // Footer
            doc.fontSize(8)
                .font("Helvetica")
                .text(
                    "Thank you for your business!",
                    50,
                    doc.page.height - 100,
                    { align: "center", width: 500 }
                )
                .text(
                    `Generated on ${new Date().toLocaleString("en-IN")}`,
                    50,
                    doc.page.height - 80,
                    { align: "center", width: 500 }
                );

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};

// Generate Email HTML Template
const generateEmailTemplate = (billData, restaurantSettings, reviewLink) => {
    const currencySymbol = restaurantSettings.currency_symbol || "₹";

    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Invoice from ${restaurantSettings.restaurant_name}</title>
    <style>
        body {
            font-family: Arial, sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
        }
        .header {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 30px;
            text-align: center;
            border-radius: 10px 10px 0 0;
        }
        .header h1 {
            margin: 0;
            font-size: 28px;
        }
        .header p {
            margin: 5px 0 0 0;
            opacity: 0.9;
        }
        .content {
            background: #ffffff;
            padding: 30px;
            border: 1px solid #e0e0e0;
        }
        .bill-info {
            background: #f8f9fa;
            padding: 20px;
            border-radius: 8px;
            margin: 20px 0;
        }
        .bill-info p {
            margin: 8px 0;
        }
        .bill-info strong {
            color: #667eea;
        }
        .total-amount {
            background: #667eea;
            color: white;
            padding: 15px;
            border-radius: 8px;
            text-align: center;
            font-size: 24px;
            font-weight: bold;
            margin: 20px 0;
        }
        .button {
            display: inline-block;
            padding: 12px 30px;
            background: #667eea;
            color: white;
            text-decoration: none;
            border-radius: 5px;
            margin: 10px 5px;
            font-weight: bold;
        }
        .button:hover {
            background: #764ba2;
        }
        .button-secondary {
            background: #28a745;
        }
        .button-secondary:hover {
            background: #218838;
        }
        .footer {
            background: #f8f9fa;
            padding: 20px;
            text-align: center;
            border-radius: 0 0 10px 10px;
            border: 1px solid #e0e0e0;
            border-top: none;
        }
        .footer p {
            margin: 5px 0;
            color: #666;
            font-size: 14px;
        }
        .divider {
            height: 2px;
            background: linear-gradient(to right, #667eea, #764ba2);
            margin: 20px 0;
        }
    </style>
</head>
<body>
    <div class="header">
        <h1>🍽️ ${restaurantSettings.restaurant_name}</h1>
        <p>Thank You for Dining With Us!</p>
    </div>
    
    <div class="content">
        <h2>Dear ${billData.customer_name},</h2>
        <p>Thank you for choosing ${
            restaurantSettings.restaurant_name
        }! We hope you enjoyed your dining experience.</p>
        
        <div class="bill-info">
            <p><strong>Bill Number:</strong> ${billData.bill_number}</p>
            <p><strong>Date:</strong> ${new Date(
                billData.created_at
            ).toLocaleDateString("en-IN", {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
            })}</p>
            <p><strong>Payment Method:</strong> ${billData.payment_method.toUpperCase()}</p>
            <p><strong>Payment Status:</strong> ${billData.payment_status.toUpperCase()}</p>
        </div>
        
        <div class="total-amount">
            Total Amount: ${currencySymbol}${parseFloat(
        billData.total_amount
    ).toFixed(2)}
        </div>
        
        <div class="divider"></div>
        
        <p style="text-align: center;">
            <strong>Your invoice is attached as a PDF.</strong>
        </p>
        
        <div style="text-align: center; margin: 30px 0;">
            <a href="${reviewLink}" class="button button-secondary">⭐ Leave a Review</a>
        </div>
        
        <div class="divider"></div>
        
        <h3>📍 Visit Us Again!</h3>
        <p>${restaurantSettings.restaurant_address || ""}</p>
        <p>📞 ${restaurantSettings.restaurant_phone || ""}</p>
        <p>📧 ${restaurantSettings.restaurant_email || ""}</p>
        
        ${
            billData.notes
                ? `
        <div style="background: #fff3cd; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <strong>Note:</strong> ${billData.notes}
        </div>
        `
                : ""
        }
    </div>
    
    <div class="footer">
        <p>Thank you for your business! We look forward to serving you again.</p>
        <p style="font-size: 12px; color: #999;">
            This is an automated email. Please do not reply to this message.
        </p>
        <p style="font-size: 12px; color: #999;">
            © ${new Date().getFullYear()} ${
        restaurantSettings.restaurant_name
    }. All rights reserved.
        </p>
    </div>
</body>
</html>
    `;
};

// Send Bill Email
const sendBillEmail = async (billId) => {
    try {
        // Fetch bill details
        const billResult = await db.query(`SELECT * FROM bills WHERE id = $1`, [
            billId,
        ]);

        if (billResult.rows.length === 0) {
            throw new Error("Bill not found");
        }

        const billData = billResult.rows[0];

        // Check if customer has email
        if (!billData.customer_email) {
            return {
                success: false,
                message: "Customer email not provided",
            };
        }

        // Fetch bill items
        const itemsResult = await db.query(
            `SELECT * FROM bill_items WHERE bill_id = $1 ORDER BY id`,
            [billId]
        );

        billData.items = itemsResult.rows;

        // Fetch restaurant settings
        const settingsResult = await db.query(
            `SELECT setting_key, setting_value FROM settings`
        );

        const restaurantSettings = {};
        settingsResult.rows.forEach((row) => {
            restaurantSettings[row.setting_key] = row.setting_value;
        });

        // Generate review link (you can customize this)
        const reviewLink =
            restaurantSettings.review_link ||
            `https://g.page/r/YOUR_GOOGLE_REVIEW_LINK`;

        // Generate PDF
        const pdfBuffer = await generateBillPDF(billData, restaurantSettings);

        // Generate email HTML
        const emailHTML = generateEmailTemplate(
            billData,
            restaurantSettings,
            reviewLink
        );

        // Create transporter
        const transporter = await createTransporter();

        // Email options
        const mailOptions = {
            from: `"${
                restaurantSettings.smtp_from_name ||
                restaurantSettings.restaurant_name
            }" <${
                restaurantSettings.smtp_from_email || process.env.SMTP_FROM
            }>`,
            to: billData.customer_email,
            subject: `Invoice ${billData.bill_number} - ${restaurantSettings.restaurant_name}`,
            html: emailHTML,
            attachments: [
                {
                    filename: `Invoice_${billData.bill_number}.pdf`,
                    content: pdfBuffer,
                    contentType: "application/pdf",
                },
            ],
        };

        // Send email
        const info = await transporter.sendMail(mailOptions);

        return {
            success: true,
            message: "Email sent successfully",
            messageId: info.messageId,
        };
    } catch (error) {
        console.error("Error sending email:", error);
        return {
            success: false,
            message: "Failed to send email",
            error: error.message,
        };
    }
};

module.exports = {
    sendBillEmail,
    generateBillPDF,
};
