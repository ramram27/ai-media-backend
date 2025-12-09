import OpenAI from "openai";
import dotenv from "dotenv";
dotenv.config();

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

try {
    const res = await client.models.list();
    console.log("✅ Connected!", res.data.length, "models available");
} catch (err) {
    console.log("❌ Failed:", err.message);
}
