
import { GoogleGenAI } from "@google/genai";
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// simple way to read .env.local without external deps for this test script
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, '../.env.local');

let apiKey = '';
try {
    const envContent = fs.readFileSync(envPath, 'utf-8');
    const match = envContent.match(/GEMINI_API_KEY=(.*)/);
    if (match) {
        apiKey = match[1].trim();
    }
} catch (e) {
    console.error("Could not read .env.local");
}

console.log("Found Key length:", apiKey.length);
if (apiKey.length < 10) {
    console.error("Key seems too short or missing.");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

async function test() {
    try {
        console.log("Attempting to connect to Gemini...");
        const response = await ai.models.generateContent({
            model: "gemini-1.5-flash",
            contents: {
                parts: [{ text: "Hello, are you working?" }]
            }
        });
        console.log("Success! API responded:");
        console.log(response.text());
    } catch (error) {
        console.error("API Error:", error.message);
    }
}

test();
