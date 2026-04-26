import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';
dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function test() {
  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: 'Find a local coffee shop in San Francisco',
    config: {
      tools: [{ googleMaps: {} }],
    }
  });
  console.log(JSON.stringify(response.candidates[0].groundingMetadata.groundingChunks, null, 2));
}
test();
