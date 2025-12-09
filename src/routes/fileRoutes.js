import express from "express";
import multer from "multer";
import path from "path";
import fs from "fs";
import { MediaFile } from "../models/MediaFile.js";
import { auth } from "../middlewares/auth.js";
import { generateMetadataForFile } from "../services/aiService.js";

const router = express.Router();

const uploadDir = path.join(process.cwd(), "src", "uploads");
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const unique = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, unique + path.extname(file.originalname));
    }
});

const upload = multer({ storage });

// Upload file
router.post("/upload", auth, upload.single("file"), async (req, res, next) => {
    try {
        const file = req.file;
        if (!file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        // Create doc with status=uploading
        const media = await MediaFile.create({
            owner: req.user._id,
            originalName: file.originalname,
            fileName: file.filename,
            mimeType: file.mimetype,
            size: file.size,
            status: "analyzing"
        });

        // Trigger AI analysis (simple async, not queued)
        generateMetadataForFile(media)
            .then(async (meta) => {
                await MediaFile.findByIdAndUpdate(media._id, {
                    status: "ready",
                    description: meta.description,
                    tags: meta.tags,
                    topics: meta.topics,
                    embedding: meta.embedding
                });
            })
            .catch(async (err) => {
                console.error("AI analysis failed", err);
                await MediaFile.findByIdAndUpdate(media._id, {
                    status: "error",
                    errorMessage: "AI analysis failed"
                });
            });

        res.status(201).json(media);
    } catch (err) {
        next(err);
    }
});

// List files with filters
router.get("/", auth, async (req, res, next) => {
    try {
        const { type, tag, topic } = req.query;
        const query = { owner: req.user._id };

        if (type) {
            if (type === "image") {
                query.mimeType = { $regex: "^image/" };
            } else if (type === "video") {
                query.mimeType = { $regex: "^video/" };
            } else if (type === "document") {
                query.mimeType = { $nin: [/^image\//, /^video\//] };
            }
        }

        if (tag) query.tags = tag;
        if (topic) query.topics = topic;

        const files = await MediaFile.find(query).sort({ createdAt: -1 });
        res.json(files);
    } catch (err) {
        next(err);
    }
});

// Get file detail
router.get("/:id", auth, async (req, res, next) => {
    try {
        const file = await MediaFile.findOne({ _id: req.params.id, owner: req.user._id });
        if (!file) return res.status(404).json({ message: "File not found" });
        res.json(file);
    } catch (err) {
        next(err);
    }
});

// Download file
router.get("/:id/download", auth, async (req, res, next) => {
    try {
        const file = await MediaFile.findOne({ _id: req.params.id, owner: req.user._id });
        if (!file) return res.status(404).json({ message: "File not found" });

        const filePath = path.join(uploadDir, file.fileName);
        if (!fs.existsSync(filePath)) {
            return res.status(404).json({ message: "File missing on server" });
        }
        res.download(filePath, file.originalName);
    } catch (err) {
        next(err);
    }
});

export default router;
