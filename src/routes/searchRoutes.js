import express from "express";
import { auth } from "../middlewares/auth.js";
import { MediaFile } from "../models/MediaFile.js";
import { generateQueryEmbedding } from "../services/aiService.js";
import { cosineSimilarity } from "../services/searchService.js";

const router = express.Router();

// Semantic search
router.get("/", auth, async (req, res, next) => {
    try {
        const { q } = req.query;
        if (!q) return res.status(400).json({ message: "Query (q) is required" });

        const queryEmbedding = await generateQueryEmbedding(q);

        const files = await MediaFile.find({
            owner: req.user._id,
            embedding: { $exists: true, $ne: null }
        });

        const scored = files
            .map((file) => {
                const score = cosineSimilarity(queryEmbedding, file.embedding || []);
                return { file, score };
            })
            .sort((a, b) => b.score - a.score);

        res.json(
            scored.map(({ file, score }) => ({
                ...file.toObject(),
                relevance: score
            }))
        );
    } catch (err) {
        next(err);
    }
});

export default router;
