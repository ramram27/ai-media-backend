import mongoose from "mongoose";

const mediaFileSchema = new mongoose.Schema(
    {
        owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        originalName: { type: String, required: true },
        fileName: { type: String, required: true },
        mimeType: { type: String, required: true },
        size: { type: Number, required: true },
        status: {
            type: String,
            enum: ["uploading", "analyzing", "ready", "error"],
            default: "uploading"
        },
        description: { type: String },
        tags: [{ type: String }],
        topics: [{ type: String }],
        embedding: { type: [Number] }, // semantic vector for search
        errorMessage: { type: String }
    },
    { timestamps: true }
);

export const MediaFile = mongoose.model("MediaFile", mediaFileSchema);
