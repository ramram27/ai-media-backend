import express from "express";
import cors from "cors";
import morgan from "morgan";
import { connectDB } from "../src/config/db.js";
import { config } from "../src/config/env.js";
import authRoutes from "../src/routes/authRoutes.js";
import fileRoutes from "../src/routes/fileRoutes.js";
import searchRoutes from "../src/routes/searchRoutes.js";
import { errorHandler } from "../src/middlewares/errorHandler.js";
import path from "path";

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

// Static previews
const uploadsPath = path.join(process.cwd(), "src", "uploads");
app.use("/uploads", express.static(uploadsPath));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/files", fileRoutes);
app.use("/api/search", searchRoutes);

app.get("/", (req, res) => {
    res.send("AI Media Library Backend");
});

app.use(errorHandler);

connectDB().then(() => {
    app.listen(config.port, () => {
        console.log("Server running on port", config.port);
    });
});
