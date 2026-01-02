
import { GoogleGenAI, Type } from "@google/genai";
import { Suggestion } from "./types";

// Fix: Initialize GoogleGenAI with process.env.API_KEY directly as per SDK guidelines.
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getCopilotSuggestions = async (context: string, mode: string): Promise<Suggestion[]> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `User is writing a piece of content. Context so far: "${context}". Current Copilot Mode: ${mode}. Provide 3 short, non-intrusive suggestions for what to write next or how to improve the current thought. Keep them brief (under 10 words).`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING },
              type: { type: Type.STRING, enum: ['continuation', 'refinement', 'insight'] },
              confidence: { type: Type.NUMBER }
            },
            required: ['text', 'type', 'confidence']
          }
        }
      }
    });

    const results = JSON.parse(response.text || '[]');
    return results.map((r: any, index: number) => ({
      ...r,
      id: `suggest-${Date.now()}-${index}`
    }));
  } catch (error) {
    console.error("Gemini Error:", error);
    return [];
  }
};
