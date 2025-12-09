import OpenAI from "openai";
import { config } from "../config/env.js";

let client = null;
if (config.openaiApiKey) {
    client = new OpenAI({ apiKey: config.openaiApiKey });
}

export async function generateMetadataForFile(fileDoc) {
    if (!client) {
        // fallback if no API key – just dummy values
        return {
            description: `File named ${fileDoc.originalName}`,
            tags: ["untagged"],
            topics: ["general"],
            embedding: Array(128).fill(0) // dummy vector
        };
    }

    const prompt = `
You are helping organize a media library.

Given this information about a file:
- original file name: ${fileDoc.originalName}
- MIME type: ${fileDoc.mimeType}

Return JSON with:
- description: a short human-friendly sentence.
- tags: array of 3-8 keywords.
- topics: array of 1-4 higher-level themes.

Respond ONLY with JSON.
`;

    const completion = await client.responses.create({
        model: "gpt-4.1-mini",
        input: prompt,
        response_format: { type: "json_object" }
    });

    const content = completion.output[0].content[0].text; // model’s JSON string
    const parsed = JSON.parse(content);

    // Embedding for semantic search
    const embedRes = await client.embeddings.create({
        model: "text-embedding-3-small",
        input: `${parsed.description}\nTags: ${parsed.tags.join(", ")}\nTopics: ${parsed.topics.join(", ")}`
    });

    const embedding = embedRes.data[0].embedding;

    return {
        description: parsed.description,
        tags: parsed.tags,
        topics: parsed.topics,
        embedding
    };
}

export async function generateQueryEmbedding(query) {
    if (!client) {
        return Array(128).fill(0);
    }
    const embedRes = await client.embeddings.create({
        model: "text-embedding-3-small",
        input: query
    });
    return embedRes.data[0].embedding;
}
