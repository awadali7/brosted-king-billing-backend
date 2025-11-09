// routes/uploadRoutes.js
const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { authenticateToken } = require("../middleware/auth");

// Create uploads directory if it doesn't exist
const uploadsDir = path.join(__dirname, "../uploads");
if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true });
}

// Create subdirectories for different file types
const subdirs = ["items", "categories", "receipts", "documents"];
subdirs.forEach((dir) => {
    const subdir = path.join(uploadsDir, dir);
    if (!fs.existsSync(subdir)) {
        fs.mkdirSync(subdir, { recursive: true });
    }
});

// Configure storage
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const type = req.params.type || req.body.type || "documents";
        const destPath = path.join(uploadsDir, type);
        cb(null, destPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        const ext = path.extname(file.originalname);
        const nameWithoutExt = path.basename(file.originalname, ext);
        const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, "-");
        cb(null, sanitizedName + "-" + uniqueSuffix + ext);
    },
});

// File filter
const fileFilter = (req, file, cb) => {
    // Allowed file types
    const allowedTypes = [
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
        "application/pdf",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ];

    if (allowedTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(
            new Error(
                "Invalid file type. Only images (JPEG, PNG, GIF, WebP) and documents (PDF, DOC, DOCX) are allowed."
            ),
            false
        );
    }
};

// Configure multer
const upload = multer({
    storage: storage,
    fileFilter: fileFilter,
    limits: {
        fileSize: 5 * 1024 * 1024, // 5MB limit
    },
});

/**
 * @swagger
 * /api/upload/{type}:
 *   post:
 *     summary: Upload a file
 *     tags: [Upload]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, categories, receipts, documents]
 *         description: Type of file being uploaded
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               file:
 *                 type: string
 *                 format: binary
 *     responses:
 *       200:
 *         description: File uploaded successfully
 *       400:
 *         description: Invalid file or missing file
 *       500:
 *         description: Server error
 */
router.post("/:type", authenticateToken, upload.single("file"), (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "No file uploaded",
            });
        }

        const fileUrl = `/uploads/${req.params.type}/${req.file.filename}`;

        res.json({
            success: true,
            message: "File uploaded successfully",
            data: {
                filename: req.file.filename,
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size,
                url: fileUrl,
                path: req.file.path,
            },
        });
    } catch (error) {
        console.error("Error uploading file:", error);
        res.status(500).json({
            success: false,
            message: "Failed to upload file",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/upload/multiple/{type}:
 *   post:
 *     summary: Upload multiple files
 *     tags: [Upload]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, categories, receipts, documents]
 *         description: Type of files being uploaded
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               files:
 *                 type: array
 *                 items:
 *                   type: string
 *                   format: binary
 *     responses:
 *       200:
 *         description: Files uploaded successfully
 *       400:
 *         description: Invalid files or missing files
 *       500:
 *         description: Server error
 */
router.post(
    "/multiple/:type",
    authenticateToken,
    upload.array("files", 10),
    (req, res) => {
        try {
            if (!req.files || req.files.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No files uploaded",
                });
            }

            const uploadedFiles = req.files.map((file) => ({
                filename: file.filename,
                originalname: file.originalname,
                mimetype: file.mimetype,
                size: file.size,
                url: `/uploads/${req.params.type}/${file.filename}`,
                path: file.path,
            }));

            res.json({
                success: true,
                message: `${uploadedFiles.length} file(s) uploaded successfully`,
                data: uploadedFiles,
            });
        } catch (error) {
            console.error("Error uploading files:", error);
            res.status(500).json({
                success: false,
                message: "Failed to upload files",
                error: error.message,
            });
        }
    }
);

/**
 * @swagger
 * /api/upload/list/{type}:
 *   get:
 *     summary: List all uploaded files of a type
 *     tags: [Upload]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, categories, receipts, documents]
 *         description: Type of files to list
 *     responses:
 *       200:
 *         description: List of files
 *       500:
 *         description: Server error
 */
router.get("/list/:type", authenticateToken, (req, res) => {
    try {
        const type = req.params.type;
        const dirPath = path.join(uploadsDir, type);

        if (!fs.existsSync(dirPath)) {
            return res.json({
                success: true,
                message: "No files found",
                data: [],
            });
        }

        const files = fs.readdirSync(dirPath);

        const fileList = files.map((filename) => {
            const filePath = path.join(dirPath, filename);
            const stats = fs.statSync(filePath);

            return {
                filename: filename,
                url: `/uploads/${type}/${filename}`,
                size: stats.size,
                created: stats.birthtime,
                modified: stats.mtime,
            };
        });

        res.json({
            success: true,
            message: "Files retrieved successfully",
            data: fileList,
            count: fileList.length,
        });
    } catch (error) {
        console.error("Error listing files:", error);
        res.status(500).json({
            success: false,
            message: "Failed to list files",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/upload/{type}/{filename}:
 *   delete:
 *     summary: Delete an uploaded file
 *     tags: [Upload]
 *     parameters:
 *       - in: path
 *         name: type
 *         required: true
 *         schema:
 *           type: string
 *           enum: [items, categories, receipts, documents]
 *       - in: path
 *         name: filename
 *         required: true
 *         schema:
 *           type: string
 *         description: Name of the file to delete
 *     responses:
 *       200:
 *         description: File deleted successfully
 *       404:
 *         description: File not found
 *       500:
 *         description: Server error
 */
router.delete("/:type/:filename", authenticateToken, (req, res) => {
    try {
        const { type, filename } = req.params;
        const filePath = path.join(uploadsDir, type, filename);

        if (!fs.existsSync(filePath)) {
            return res.status(404).json({
                success: false,
                message: "File not found",
            });
        }

        fs.unlinkSync(filePath);

        res.json({
            success: true,
            message: "File deleted successfully",
        });
    } catch (error) {
        console.error("Error deleting file:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete file",
            error: error.message,
        });
    }
});

/**
 * @swagger
 * /api/upload/info:
 *   get:
 *     summary: Get upload configuration information
 *     tags: [Upload]
 *     responses:
 *       200:
 *         description: Upload configuration
 */
router.get("/info", authenticateToken, (req, res) => {
    res.json({
        success: true,
        message: "Upload configuration",
        data: {
            max_file_size: "5MB",
            max_files_per_request: 10,
            allowed_types: [
                "image/jpeg",
                "image/jpg",
                "image/png",
                "image/gif",
                "image/webp",
                "application/pdf",
                "application/msword",
                "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            ],
            upload_categories: ["items", "categories", "receipts", "documents"],
            endpoints: {
                single_upload: "POST /api/upload/{type}",
                multiple_upload: "POST /api/upload/multiple/{type}",
                list_files: "GET /api/upload/list/{type}",
                delete_file: "DELETE /api/upload/{type}/{filename}",
            },
            examples: {
                upload_item_image:
                    "POST /api/upload/items with file in 'file' field",
                upload_multiple_receipts:
                    "POST /api/upload/multiple/receipts with files in 'files' field",
                list_item_images: "GET /api/upload/list/items",
                delete_file: "DELETE /api/upload/items/filename.jpg",
            },
        },
    });
});

// Error handling middleware for multer
router.use((error, req, res, next) => {
    if (error instanceof multer.MulterError) {
        if (error.code === "LIMIT_FILE_SIZE") {
            return res.status(400).json({
                success: false,
                message: "File too large. Maximum size is 5MB.",
            });
        }
        if (error.code === "LIMIT_FILE_COUNT") {
            return res.status(400).json({
                success: false,
                message: "Too many files. Maximum is 10 files per request.",
            });
        }
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }

    if (error) {
        return res.status(400).json({
            success: false,
            message: error.message,
        });
    }

    next();
});

module.exports = router;
